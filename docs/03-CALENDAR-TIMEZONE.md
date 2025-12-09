# Gestão de Calendário e Fusos Horários

## Princípios Fundamentais

1. **Armazenar SEMPRE em UTC** no banco de dados
2. **Converter para timezone local** apenas na exibição
3. **Receber timezone do cliente** em todas as requisições de criação/edição
4. **Validar conflitos em UTC** para garantir consistência

---

## Utilitários de Timezone

```typescript
// packages/shared/utils/timezone.ts
import { zonedTimeToUtc, utcToZonedTime, format } from 'date-fns-tz';
import { parseISO, isWithinInterval, areIntervalsOverlapping } from 'date-fns';

export class TimezoneUtils {
  /**
   * Converte horário local para UTC
   * @param localDateTime - Data/hora no timezone local (ex: "2024-01-15T09:00:00")
   * @param timezone - Timezone do tenant (ex: "America/Sao_Paulo")
   */
  static toUTC(localDateTime: string | Date, timezone: string): Date {
    const date = typeof localDateTime === 'string' ? parseISO(localDateTime) : localDateTime;
    return zonedTimeToUtc(date, timezone);
  }

  /**
   * Converte UTC para horário local
   */
  static fromUTC(utcDateTime: Date, timezone: string): Date {
    return utcToZonedTime(utcDateTime, timezone);
  }

  /**
   * Formata data UTC para exibição no timezone local
   */
  static formatInTimezone(
    utcDateTime: Date,
    timezone: string,
    formatStr: string = 'dd/MM/yyyy HH:mm',
  ): string {
    const zonedDate = utcToZonedTime(utcDateTime, timezone);
    return format(zonedDate, formatStr, { timeZone: timezone });
  }

  /**
   * Obtém o dia da semana no timezone local (0 = Domingo)
   */
  static getDayOfWeekInTimezone(utcDateTime: Date, timezone: string): number {
    const zonedDate = utcToZonedTime(utcDateTime, timezone);
    return zonedDate.getDay();
  }

  /**
   * Verifica se dois intervalos se sobrepõem
   */
  static intervalsOverlap(
    start1: Date,
    end1: Date,
    start2: Date,
    end2: Date,
  ): boolean {
    return areIntervalsOverlapping(
      { start: start1, end: end1 },
      { start: start2, end: end2 },
    );
  }
}
```

---

## Serviço de Disponibilidade

```typescript
// src/modules/availability/availability.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { TimezoneUtils } from '@shared/utils/timezone';
import { 
  startOfDay, endOfDay, addMinutes, setHours, setMinutes, 
  eachDayOfInterval, isBefore, isAfter 
} from 'date-fns';

interface TimeSlot {
  startTime: Date;  // UTC
  endTime: Date;    // UTC
  available: boolean;
}

interface AvailabilityQuery {
  tenantId: string;
  date: string;           // "2024-01-15"
  serviceId: string;
  timezone: string;       // Timezone do cliente
}

@Injectable()
export class AvailabilityService {
  constructor(private prisma: PrismaService) {}

  /**
   * Retorna slots disponíveis para um dia específico
   */
  async getAvailableSlots(query: AvailabilityQuery): Promise<TimeSlot[]> {
    const { tenantId, date, serviceId, timezone } = query;

    // 1. Buscar configurações do tenant
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { settings: true },
    });

    if (!tenant) throw new BadRequestException('Tenant não encontrado');

    const tenantTimezone = tenant.timezone;
    const settings = tenant.settings;

    // 2. Buscar serviço para saber a duração
    const service = await this.prisma.service.findFirst({
      where: { id: serviceId, tenantId },
    });

    if (!service) throw new BadRequestException('Serviço não encontrado');

    // 3. Converter data para o timezone do tenant
    const targetDate = TimezoneUtils.toUTC(`${date}T00:00:00`, tenantTimezone);
    const dayOfWeek = TimezoneUtils.getDayOfWeekInTimezone(targetDate, tenantTimezone);

    // 4. Buscar horário de funcionamento do dia
    const businessHours = await this.prisma.businessHours.findUnique({
      where: { tenantId_dayOfWeek: { tenantId, dayOfWeek } },
    });

    if (!businessHours || !businessHours.isEnabled) {
      return []; // Fechado neste dia
    }

    // 5. Gerar slots baseado no horário de funcionamento
    const slots = this.generateTimeSlots(
      date,
      businessHours.startTime,
      businessHours.endTime,
      service.durationMinutes,
      settings?.bufferBetweenMinutes || 0,
      tenantTimezone,
    );

    // 6. Buscar agendamentos existentes no período
    const dayStart = TimezoneUtils.toUTC(`${date}T00:00:00`, tenantTimezone);
    const dayEnd = TimezoneUtils.toUTC(`${date}T23:59:59`, tenantTimezone);

    const existingAppointments = await this.prisma.appointment.findMany({
      where: {
        tenantId,
        startTime: { gte: dayStart },
        endTime: { lte: dayEnd },
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
    });

    // 7. Buscar bloqueios de horário
    const blockedTimes = await this.prisma.blockedTime.findMany({
      where: {
        tenantId,
        OR: [
          { startTime: { lte: dayEnd }, endTime: { gte: dayStart } },
        ],
      },
    });

    // 8. Marcar slots indisponíveis
    return slots.map((slot) => {
      // Verificar conflito com agendamentos
      const hasConflict = existingAppointments.some((apt) =>
        TimezoneUtils.intervalsOverlap(
          slot.startTime,
          slot.endTime,
          apt.startTime,
          apt.endTime,
        ),
      );

      // Verificar bloqueios
      const isBlocked = blockedTimes.some((block) =>
        TimezoneUtils.intervalsOverlap(
          slot.startTime,
          slot.endTime,
          block.startTime,
          block.endTime,
        ),
      );

      // Verificar antecedência mínima
      const minAdvanceMs = (settings?.minAdvanceBookingHours || 1) * 60 * 60 * 1000;
      const isTooSoon = slot.startTime.getTime() < Date.now() + minAdvanceMs;

      return {
        ...slot,
        available: !hasConflict && !isBlocked && !isTooSoon,
      };
    });
  }

  /**
   * Gera slots de tempo para um dia
   */
  private generateTimeSlots(
    date: string,
    startTimeStr: string,  // "09:00"
    endTimeStr: string,    // "18:00"
    durationMinutes: number,
    bufferMinutes: number,
    timezone: string,
  ): TimeSlot[] {
    const slots: TimeSlot[] = [];
    
    const [startHour, startMin] = startTimeStr.split(':').map(Number);
    const [endHour, endMin] = endTimeStr.split(':').map(Number);

    // Criar datetime local e converter para UTC
    let currentTime = TimezoneUtils.toUTC(
      `${date}T${startTimeStr}:00`,
      timezone,
    );
    
    const endTime = TimezoneUtils.toUTC(
      `${date}T${endTimeStr}:00`,
      timezone,
    );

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

  /**
   * Verifica se um horário específico está disponível
   */
  async isSlotAvailable(
    tenantId: string,
    startTime: Date,
    endTime: Date,
  ): Promise<{ available: boolean; reason?: string }> {
    // 1. Verificar conflitos com agendamentos existentes
    const conflictingAppointment = await this.prisma.appointment.findFirst({
      where: {
        tenantId,
        status: { in: ['PENDING', 'CONFIRMED'] },
        OR: [
          {
            startTime: { lt: endTime },
            endTime: { gt: startTime },
          },
        ],
      },
    });

    if (conflictingAppointment) {
      return { available: false, reason: 'Horário já possui agendamento' };
    }

    // 2. Verificar bloqueios
    const blockedTime = await this.prisma.blockedTime.findFirst({
      where: {
        tenantId,
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });

    if (blockedTime) {
      return { available: false, reason: blockedTime.reason || 'Horário bloqueado' };
    }

    return { available: true };
  }
}
```

---

## Prevenção de Conflitos em Tempo Real

```typescript
// src/modules/appointments/appointments.service.ts
import { Injectable, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AvailabilityService } from '../availability/availability.service';
import { NotificationsService } from '../notifications/notifications.service';
import { GoogleCalendarService } from '../google-calendar/google-calendar.service';
import { TimezoneUtils } from '@shared/utils/timezone';
import { Prisma } from '@prisma/client';

@Injectable()
export class AppointmentsService {
  constructor(
    private prisma: PrismaService,
    private availabilityService: AvailabilityService,
    private notificationsService: NotificationsService,
    private googleCalendarService: GoogleCalendarService,
  ) {}

  async create(tenantId: string, dto: CreateAppointmentDto) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { settings: true },
    });

    // Converter horários para UTC
    const startTimeUTC = TimezoneUtils.toUTC(dto.startTime, tenant.timezone);
    const endTimeUTC = TimezoneUtils.toUTC(dto.endTime, tenant.timezone);

    // Usar transação com lock para prevenir race conditions
    return this.prisma.$transaction(async (tx) => {
      // 1. Verificar disponibilidade com lock
      const conflictCheck = await tx.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(*) as count
        FROM "Appointment"
        WHERE "tenantId" = ${tenantId}
          AND "status" IN ('PENDING', 'CONFIRMED')
          AND "startTime" < ${endTimeUTC}
          AND "endTime" > ${startTimeUTC}
        FOR UPDATE
      `;

      if (Number(conflictCheck[0].count) > 0) {
        throw new ConflictException('Este horário não está mais disponível');
      }

      // 2. Verificar bloqueios
      const blockCheck = await tx.blockedTime.findFirst({
        where: {
          tenantId,
          startTime: { lt: endTimeUTC },
          endTime: { gt: startTimeUTC },
        },
      });

      if (blockCheck) {
        throw new BadRequestException('Este horário está bloqueado');
      }

      // 3. Criar ou buscar cliente
      let customer = await tx.customer.findUnique({
        where: { tenantId_email: { tenantId, email: dto.customerEmail } },
      });

      if (!customer) {
        customer = await tx.customer.create({
          data: {
            tenantId,
            email: dto.customerEmail,
            name: dto.customerName,
            phone: dto.customerPhone,
          },
        });
      }

      // 4. Criar agendamento
      const appointment = await tx.appointment.create({
        data: {
          tenantId,
          customerId: customer.id,
          serviceId: dto.serviceId,
          userId: dto.userId,
          startTime: startTimeUTC,
          endTime: endTimeUTC,
          status: 'CONFIRMED',
          notes: dto.notes,
        },
        include: {
          customer: true,
          service: true,
          tenant: true,
        },
      });

      return appointment;
    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    }).then(async (appointment) => {
      // 5. Enviar notificação (fora da transação)
      await this.notificationsService.sendConfirmation(appointment);

      // 6. Sincronizar com Google Calendar
      await this.googleCalendarService.createEvent(appointment);

      return appointment;
    });
  }

  async cancel(tenantId: string, appointmentId: string, reason?: string) {
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      include: { customer: true, service: true, tenant: true },
    });

    if (!appointment) {
      throw new BadRequestException('Agendamento não encontrado');
    }

    if (appointment.status === 'CANCELLED') {
      throw new BadRequestException('Agendamento já foi cancelado');
    }

    // Atualizar status
    const updated = await this.prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelReason: reason,
      },
      include: { customer: true, service: true, tenant: true },
    });

    // Enviar notificação de cancelamento
    await this.notificationsService.sendCancellation(updated, reason);

    // Remover do Google Calendar
    if (updated.googleEventId) {
      await this.googleCalendarService.deleteEvent(tenantId, updated.googleEventId);
    }

    return updated;
  }

  async reschedule(
    tenantId: string,
    appointmentId: string,
    newStartTime: string,
    newEndTime: string,
  ) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    
    const newStartUTC = TimezoneUtils.toUTC(newStartTime, tenant.timezone);
    const newEndUTC = TimezoneUtils.toUTC(newEndTime, tenant.timezone);

    // Verificar disponibilidade do novo horário (excluindo o próprio agendamento)
    const conflict = await this.prisma.appointment.findFirst({
      where: {
        tenantId,
        id: { not: appointmentId },
        status: { in: ['PENDING', 'CONFIRMED'] },
        startTime: { lt: newEndUTC },
        endTime: { gt: newStartUTC },
      },
    });

    if (conflict) {
      throw new ConflictException('Novo horário não está disponível');
    }

    const updated = await this.prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        startTime: newStartUTC,
        endTime: newEndUTC,
      },
      include: { customer: true, service: true, tenant: true },
    });

    // Notificar sobre reagendamento
    await this.notificationsService.sendReschedule(updated);

    // Atualizar no Google Calendar
    if (updated.googleEventId) {
      await this.googleCalendarService.updateEvent(updated);
    }

    return updated;
  }
}
```

---

## DTOs com Validação

```typescript
// src/modules/appointments/dto/create-appointment.dto.ts
import { IsString, IsEmail, IsOptional, IsDateString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAppointmentDto {
  @ApiProperty({ example: 'João Silva' })
  @IsString()
  customerName: string;

  @ApiProperty({ example: 'joao@email.com' })
  @IsEmail()
  customerEmail: string;

  @ApiProperty({ example: '11999999999', required: false })
  @IsOptional()
  @IsString()
  customerPhone?: string;

  @ApiProperty({ example: 'uuid-do-servico' })
  @IsUUID()
  serviceId: string;

  @ApiProperty({ example: 'uuid-do-funcionario', required: false })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiProperty({ example: '2024-01-15T09:00:00' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ example: '2024-01-15T10:00:00' })
  @IsDateString()
  endTime: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
```
