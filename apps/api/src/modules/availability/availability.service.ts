import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { addMinutes } from 'date-fns';
import { zonedTimeToUtc, utcToZonedTime } from 'date-fns-tz';

export interface TimeSlot {
  startTime: Date;
  endTime: Date;
  available: boolean;
}

@Injectable()
export class AvailabilityService {
  constructor(private prisma: PrismaService) {}

  async getAvailableSlots(
    tenantId: string,
    date: string,
    serviceId: string,
  ): Promise<TimeSlot[]> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { settings: true },
    });

    if (!tenant) {
      throw new BadRequestException('Tenant não encontrado');
    }

    const service = await this.prisma.service.findFirst({
      where: { id: serviceId, tenantId },
    });

    if (!service) {
      throw new BadRequestException('Serviço não encontrado');
    }

    // Obter dia da semana
    const targetDate = new Date(date);
    const dayOfWeek = targetDate.getDay();

    // Buscar horário de funcionamento
    const businessHours = await this.prisma.businessHours.findUnique({
      where: { tenantId_dayOfWeek: { tenantId, dayOfWeek } },
    });

    if (!businessHours || !businessHours.isEnabled) {
      return [];
    }

    // Gerar slots
    const slots = this.generateTimeSlots(
      date,
      businessHours.startTime,
      businessHours.endTime,
      service.durationMinutes,
      tenant.settings?.bufferBetweenMinutes || 0,
      tenant.timezone,
    );

    // Buscar agendamentos existentes
    const dayStart = zonedTimeToUtc(new Date(`${date}T00:00:00`), tenant.timezone);
    const dayEnd = zonedTimeToUtc(new Date(`${date}T23:59:59`), tenant.timezone);

    const existingAppointments = await this.prisma.appointment.findMany({
      where: {
        tenantId,
        startTime: { gte: dayStart },
        endTime: { lte: dayEnd },
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
    });

    // Buscar bloqueios
    const blockedTimes = await this.prisma.blockedTime.findMany({
      where: {
        tenantId,
        OR: [{ startTime: { lte: dayEnd }, endTime: { gte: dayStart } }],
      },
    });

    // Marcar slots indisponíveis
    const minAdvanceMs = (tenant.settings?.minAdvanceBookingHours || 1) * 60 * 60 * 1000;

    return slots.map((slot) => {
      const hasConflict = existingAppointments.some(
        (apt) => slot.startTime < apt.endTime && slot.endTime > apt.startTime,
      );

      const isBlocked = blockedTimes.some(
        (block) => slot.startTime < block.endTime && slot.endTime > block.startTime,
      );

      const isTooSoon = slot.startTime.getTime() < Date.now() + minAdvanceMs;

      return {
        ...slot,
        available: !hasConflict && !isBlocked && !isTooSoon,
      };
    });
  }

  private generateTimeSlots(
    date: string,
    startTimeStr: string,
    endTimeStr: string,
    durationMinutes: number,
    bufferMinutes: number,
    timezone: string,
  ): TimeSlot[] {
    const slots: TimeSlot[] = [];

    let currentTime = zonedTimeToUtc(new Date(`${date}T${startTimeStr}:00`), timezone);
    const endTime = zonedTimeToUtc(new Date(`${date}T${endTimeStr}:00`), timezone);

    const slotDuration = durationMinutes + bufferMinutes;

    while (addMinutes(currentTime, durationMinutes) <= endTime) {
      slots.push({
        startTime: currentTime,
        endTime: addMinutes(currentTime, durationMinutes),
        available: true,
      });
      currentTime = addMinutes(currentTime, slotDuration);
    }

    return slots;
  }

  async getBusinessHours(tenantId: string) {
    return this.prisma.businessHours.findMany({
      where: { tenantId },
      orderBy: { dayOfWeek: 'asc' },
    });
  }

  async updateBusinessHours(
    tenantId: string,
    data: { dayOfWeek: number; startTime: string; endTime: string; isEnabled: boolean }[],
  ) {
    const operations = data.map((item) =>
      this.prisma.businessHours.upsert({
        where: { tenantId_dayOfWeek: { tenantId, dayOfWeek: item.dayOfWeek } },
        update: {
          startTime: item.startTime,
          endTime: item.endTime,
          isEnabled: item.isEnabled,
        },
        create: {
          tenantId,
          dayOfWeek: item.dayOfWeek,
          startTime: item.startTime,
          endTime: item.endTime,
          isEnabled: item.isEnabled,
        },
      }),
    );

    return this.prisma.$transaction(operations);
  }

  async createBlockedTime(
    tenantId: string,
    data: { startTime: Date; endTime: Date; reason?: string; isAllDay?: boolean },
  ) {
    return this.prisma.blockedTime.create({
      data: { tenantId, ...data },
    });
  }

  async deleteBlockedTime(tenantId: string, blockedTimeId: string) {
    await this.prisma.blockedTime.deleteMany({
      where: { id: blockedTimeId, tenantId },
    });
    return { success: true };
  }
}
