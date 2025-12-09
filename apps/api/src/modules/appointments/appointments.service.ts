import { Injectable, BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AvailabilityService } from '../availability/availability.service';
import { NotificationsService } from '../notifications/notifications.service';
import { addMinutes } from 'date-fns';
import { zonedTimeToUtc } from 'date-fns-tz';

@Injectable()
export class AppointmentsService {
  constructor(
    private prisma: PrismaService,
    private availabilityService: AvailabilityService,
    private notificationsService: NotificationsService,
  ) {}

  async findAll(tenantId: string, filters?: { startDate?: Date; endDate?: Date; status?: string }) {
    return this.prisma.appointment.findMany({
      where: {
        tenantId,
        ...(filters?.startDate && { startTime: { gte: filters.startDate } }),
        ...(filters?.endDate && { endTime: { lte: filters.endDate } }),
        ...(filters?.status && { status: filters.status as any }),
      },
      include: {
        customer: true,
        service: true,
        user: { select: { id: true, name: true } },
      },
      orderBy: { startTime: 'asc' },
    });
  }

  async findById(tenantId: string, appointmentId: string) {
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      include: {
        customer: true,
        service: true,
        user: { select: { id: true, name: true } },
        tenant: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('Agendamento não encontrado');
    }

    return appointment;
  }

  async create(
    tenantId: string,
    data: {
      customerName: string;
      customerEmail: string;
      customerPhone?: string;
      serviceId: string;
      userId?: string;
      startTime: string;
      notes?: string;
    },
  ) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { settings: true },
    });

    if (!tenant) {
      throw new BadRequestException('Tenant não encontrado');
    }

    const service = await this.prisma.service.findFirst({
      where: { id: data.serviceId, tenantId },
    });

    if (!service) {
      throw new BadRequestException('Serviço não encontrado');
    }

    // Converter para UTC
    const startTimeUTC = zonedTimeToUtc(new Date(data.startTime), tenant.timezone);
    const endTimeUTC = addMinutes(startTimeUTC, service.durationMinutes);

    // Verificar conflitos
    const conflict = await this.prisma.appointment.findFirst({
      where: {
        tenantId,
        status: { in: ['PENDING', 'CONFIRMED'] },
        OR: [
          { startTime: { lt: endTimeUTC }, endTime: { gt: startTimeUTC } },
        ],
      },
    });

    if (conflict) {
      throw new ConflictException('Este horário não está disponível');
    }

    // Criar ou buscar cliente
    let customer = await this.prisma.customer.findFirst({
      where: { tenantId, email: data.customerEmail },
    });

    if (!customer) {
      customer = await this.prisma.customer.create({
        data: {
          tenantId,
          email: data.customerEmail,
          name: data.customerName,
          phone: data.customerPhone,
        },
      });
    }

    // Criar agendamento
    const appointment = await this.prisma.appointment.create({
      data: {
        tenantId,
        customerId: customer.id,
        serviceId: data.serviceId,
        userId: data.userId,
        startTime: startTimeUTC,
        endTime: endTimeUTC,
        status: 'CONFIRMED',
        notes: data.notes,
      },
      include: {
        customer: true,
        service: true,
        tenant: true,
      },
    });

    // Enviar notificação
    await this.notificationsService.sendConfirmation(appointment);

    return appointment;
  }

  async cancel(tenantId: string, appointmentId: string, reason?: string) {
    const appointment = await this.findById(tenantId, appointmentId);

    if (appointment.status === 'CANCELLED') {
      throw new BadRequestException('Agendamento já foi cancelado');
    }

    const updated = await this.prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelReason: reason,
      },
      include: {
        customer: true,
        service: true,
        tenant: true,
      },
    });

    await this.notificationsService.sendCancellation(updated, reason);

    return updated;
  }

  async complete(tenantId: string, appointmentId: string) {
    await this.findById(tenantId, appointmentId);

    return this.prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: 'COMPLETED' },
    });
  }

  async markNoShow(tenantId: string, appointmentId: string) {
    await this.findById(tenantId, appointmentId);

    return this.prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: 'NO_SHOW' },
    });
  }
}
