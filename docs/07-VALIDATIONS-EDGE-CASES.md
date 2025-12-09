# Validações e Edge Cases

## Validações de Agendamento

### 1. Horário no Passado

```typescript
// src/modules/appointments/validators/appointment.validator.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { TimezoneUtils } from '@shared/utils/timezone';
import { isBefore, addHours } from 'date-fns';

@Injectable()
export class AppointmentValidator {
  constructor(private prisma: PrismaService) {}

  async validate(
    tenantId: string,
    startTime: Date,
    endTime: Date,
    excludeAppointmentId?: string,
  ): Promise<void> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { settings: true },
    });

    if (!tenant) {
      throw new BadRequestException('Tenant não encontrado');
    }

    // 1. Verificar se horário está no passado
    if (isBefore(startTime, new Date())) {
      throw new BadRequestException('Não é possível agendar no passado');
    }

    // 2. Verificar antecedência mínima
    const minAdvanceHours = tenant.settings?.minAdvanceBookingHours || 1;
    const minAllowedTime = addHours(new Date(), minAdvanceHours);
    
    if (isBefore(startTime, minAllowedTime)) {
      throw new BadRequestException(
        `Agendamentos devem ser feitos com pelo menos ${minAdvanceHours} hora(s) de antecedência`,
      );
    }

    // 3. Verificar limite máximo de antecedência
    const maxAdvanceDays = tenant.settings?.maxAdvanceBookingDays || 30;
    const maxAllowedTime = addHours(new Date(), maxAdvanceDays * 24);
    
    if (startTime > maxAllowedTime) {
      throw new BadRequestException(
        `Agendamentos podem ser feitos com no máximo ${maxAdvanceDays} dias de antecedência`,
      );
    }

    // 4. Verificar se endTime > startTime
    if (endTime <= startTime) {
      throw new BadRequestException('Horário de término deve ser após o início');
    }

    // 5. Verificar horário de funcionamento
    await this.validateBusinessHours(tenantId, startTime, endTime, tenant.timezone);

    // 6. Verificar conflitos
    await this.validateNoConflicts(tenantId, startTime, endTime, excludeAppointmentId);

    // 7. Verificar bloqueios
    await this.validateNoBlockedTime(tenantId, startTime, endTime);
  }

  private async validateBusinessHours(
    tenantId: string,
    startTime: Date,
    endTime: Date,
    timezone: string,
  ): Promise<void> {
    const dayOfWeek = TimezoneUtils.getDayOfWeekInTimezone(startTime, timezone);
    
    const businessHours = await this.prisma.businessHours.findUnique({
      where: { tenantId_dayOfWeek: { tenantId, dayOfWeek } },
    });

    if (!businessHours || !businessHours.isEnabled) {
      const dayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
      throw new BadRequestException(`Não atendemos às ${dayNames[dayOfWeek]}s`);
    }

    // Converter horários de funcionamento para UTC para comparar
    const dateStr = TimezoneUtils.formatInTimezone(startTime, timezone, 'yyyy-MM-dd');
    const businessStart = TimezoneUtils.toUTC(`${dateStr}T${businessHours.startTime}:00`, timezone);
    const businessEnd = TimezoneUtils.toUTC(`${dateStr}T${businessHours.endTime}:00`, timezone);

    if (startTime < businessStart || endTime > businessEnd) {
      throw new BadRequestException(
        `Horário fora do expediente. Atendemos das ${businessHours.startTime} às ${businessHours.endTime}`,
      );
    }
  }

  private async validateNoConflicts(
    tenantId: string,
    startTime: Date,
    endTime: Date,
    excludeAppointmentId?: string,
  ): Promise<void> {
    const conflict = await this.prisma.appointment.findFirst({
      where: {
        tenantId,
        id: excludeAppointmentId ? { not: excludeAppointmentId } : undefined,
        status: { in: ['PENDING', 'CONFIRMED'] },
        OR: [
          {
            startTime: { lt: endTime },
            endTime: { gt: startTime },
          },
        ],
      },
      include: { service: true },
    });

    if (conflict) {
      const conflictTime = TimezoneUtils.formatInTimezone(
        conflict.startTime,
        'America/Sao_Paulo', // Idealmente pegar do tenant
        'HH:mm',
      );
      throw new BadRequestException(
        `Conflito com agendamento existente às ${conflictTime} (${conflict.service.name})`,
      );
    }
  }

  private async validateNoBlockedTime(
    tenantId: string,
    startTime: Date,
    endTime: Date,
  ): Promise<void> {
    const blocked = await this.prisma.blockedTime.findFirst({
      where: {
        tenantId,
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });

    if (blocked) {
      throw new BadRequestException(
        blocked.reason || 'Este horário está bloqueado',
      );
    }
  }
}
```

---

## Edge Cases Específicos

### 1. Cancelamento com Notificação

```typescript
// src/modules/appointments/use-cases/cancel-appointment.use-case.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { GoogleCalendarService } from '../../google-calendar/google-calendar.service';
import { differenceInHours } from 'date-fns';

interface CancelOptions {
  appointmentId: string;
  tenantId: string;
  reason?: string;
  cancelledBy: 'tenant' | 'customer';
  notifyCustomer?: boolean;
}

@Injectable()
export class CancelAppointmentUseCase {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
    private googleCalendar: GoogleCalendarService,
  ) {}

  async execute(options: CancelOptions) {
    const { appointmentId, tenantId, reason, cancelledBy, notifyCustomer = true } = options;

    // 1. Buscar agendamento
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      include: {
        customer: true,
        service: true,
        tenant: { include: { settings: true } },
      },
    });

    if (!appointment) {
      throw new BadRequestException('Agendamento não encontrado');
    }

    // 2. Verificar se já foi cancelado
    if (appointment.status === 'CANCELLED') {
      throw new BadRequestException('Este agendamento já foi cancelado');
    }

    // 3. Verificar se já foi realizado
    if (appointment.status === 'COMPLETED') {
      throw new BadRequestException('Não é possível cancelar um atendimento já realizado');
    }

    // 4. Verificar política de cancelamento (ex: mínimo 2h antes)
    const hoursUntilAppointment = differenceInHours(appointment.startTime, new Date());
    const minCancellationHours = 2; // Poderia vir das settings

    if (hoursUntilAppointment < minCancellationHours && cancelledBy === 'customer') {
      throw new BadRequestException(
        `Cancelamentos devem ser feitos com pelo menos ${minCancellationHours} horas de antecedência`,
      );
    }

    // 5. Atualizar status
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

    // 6. Enviar notificação
    if (notifyCustomer) {
      await this.notifications.sendCancellation(updated, reason);
    }

    // 7. Remover do Google Calendar
    if (updated.googleEventId) {
      await this.googleCalendar.deleteEvent(tenantId, updated.googleEventId);
    }

    return updated;
  }
}
```

### 2. Reagendamento com Validação

```typescript
// src/modules/appointments/use-cases/reschedule-appointment.use-case.ts
import { Injectable, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { AppointmentValidator } from '../validators/appointment.validator';
import { NotificationsService } from '../../notifications/notifications.service';
import { GoogleCalendarService } from '../../google-calendar/google-calendar.service';
import { TimezoneUtils } from '@shared/utils/timezone';

interface RescheduleOptions {
  appointmentId: string;
  tenantId: string;
  newStartTime: string;  // ISO string no timezone local
  newEndTime: string;
  reason?: string;
}

@Injectable()
export class RescheduleAppointmentUseCase {
  constructor(
    private prisma: PrismaService,
    private validator: AppointmentValidator,
    private notifications: NotificationsService,
    private googleCalendar: GoogleCalendarService,
  ) {}

  async execute(options: RescheduleOptions) {
    const { appointmentId, tenantId, newStartTime, newEndTime, reason } = options;

    // 1. Buscar agendamento e tenant
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      include: {
        customer: true,
        service: true,
        tenant: true,
      },
    });

    if (!appointment) {
      throw new BadRequestException('Agendamento não encontrado');
    }

    if (appointment.status === 'CANCELLED') {
      throw new BadRequestException('Não é possível reagendar um agendamento cancelado');
    }

    if (appointment.status === 'COMPLETED') {
      throw new BadRequestException('Não é possível reagendar um atendimento já realizado');
    }

    // 2. Converter para UTC
    const newStartUTC = TimezoneUtils.toUTC(newStartTime, appointment.tenant.timezone);
    const newEndUTC = TimezoneUtils.toUTC(newEndTime, appointment.tenant.timezone);

    // 3. Validar novo horário (excluindo o próprio agendamento)
    await this.validator.validate(tenantId, newStartUTC, newEndUTC, appointmentId);

    // 4. Atualizar agendamento
    const updated = await this.prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        startTime: newStartUTC,
        endTime: newEndUTC,
      },
      include: {
        customer: true,
        service: true,
        tenant: true,
      },
    });

    // 5. Notificar cliente sobre reagendamento
    await this.notifications.sendReschedule(updated);

    // 6. Atualizar Google Calendar
    if (updated.googleEventId) {
      await this.googleCalendar.updateEvent(updated);
    }

    return updated;
  }
}
```

### 3. Sincronização com Conflitos do Google Calendar

```typescript
// src/modules/google-calendar/handlers/sync-conflict.handler.ts
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { NotificationsService } from '../../notifications/notifications.service';

interface SyncConflict {
  appointmentId: string;
  googleEventId: string;
  type: 'time_mismatch' | 'deleted_remotely' | 'deleted_locally';
  localData: any;
  remoteData: any;
}

@Injectable()
export class SyncConflictHandler {
  private readonly logger = new Logger(SyncConflictHandler.name);

  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async handleConflict(conflict: SyncConflict): Promise<void> {
    this.logger.warn(`Conflito de sync detectado: ${conflict.type} - ${conflict.appointmentId}`);

    switch (conflict.type) {
      case 'deleted_remotely':
        // Evento foi deletado no Google, cancelar localmente
        await this.handleDeletedRemotely(conflict);
        break;

      case 'deleted_locally':
        // Agendamento foi cancelado localmente, deletar no Google
        await this.handleDeletedLocally(conflict);
        break;

      case 'time_mismatch':
        // Horários diferentes, resolver baseado em última atualização
        await this.handleTimeMismatch(conflict);
        break;
    }
  }

  private async handleDeletedRemotely(conflict: SyncConflict): Promise<void> {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: conflict.appointmentId },
      include: { customer: true, service: true, tenant: true },
    });

    if (!appointment || appointment.status === 'CANCELLED') return;

    // Cancelar agendamento
    await this.prisma.appointment.update({
      where: { id: conflict.appointmentId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelReason: 'Cancelado via Google Calendar',
        googleEventId: null,
      },
    });

    // Notificar sobre cancelamento
    await this.notifications.sendCancellation(
      { ...appointment, status: 'CANCELLED' } as any,
      'Cancelado via Google Calendar',
    );
  }

  private async handleDeletedLocally(conflict: SyncConflict): Promise<void> {
    // Evento local foi cancelado, mas ainda existe no Google
    // O GoogleCalendarService.deleteEvent já deve ter sido chamado
    // Este handler é para casos onde a deleção falhou
    this.logger.log(`Tentando deletar evento órfão: ${conflict.googleEventId}`);
  }

  private async handleTimeMismatch(conflict: SyncConflict): Promise<void> {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: conflict.appointmentId },
    });

    if (!appointment) return;

    const localUpdated = appointment.updatedAt;
    const remoteUpdated = new Date(conflict.remoteData.updated);

    // Usar a versão mais recente
    if (remoteUpdated > localUpdated) {
      // Google é mais recente, atualizar local
      await this.prisma.appointment.update({
        where: { id: conflict.appointmentId },
        data: {
          startTime: new Date(conflict.remoteData.start.dateTime),
          endTime: new Date(conflict.remoteData.end.dateTime),
          lastSyncedAt: new Date(),
        },
      });
      this.logger.log(`Conflito resolvido: mantido versão do Google`);
    } else {
      // Local é mais recente, será atualizado na próxima sync
      this.logger.log(`Conflito resolvido: mantido versão local`);
    }
  }
}
```

### 4. Tratamento de Falhas de Email

```typescript
// src/modules/notifications/handlers/email-failure.handler.ts
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

interface EmailFailure {
  appointmentId: string;
  type: 'confirmation' | 'reminder' | 'cancellation';
  error: string;
  attempts: number;
}

@Injectable()
export class EmailFailureHandler {
  private readonly logger = new Logger(EmailFailureHandler.name);
  private readonly MAX_RETRIES = 3;

  constructor(private prisma: PrismaService) {}

  async handleFailure(failure: EmailFailure): Promise<boolean> {
    this.logger.warn(
      `Falha ao enviar email (${failure.type}): ${failure.error} - Tentativa ${failure.attempts}`,
    );

    if (failure.attempts >= this.MAX_RETRIES) {
      // Registrar falha permanente
      await this.logPermanentFailure(failure);
      return false;
    }

    // Retornar true para indicar que deve tentar novamente
    return true;
  }

  private async logPermanentFailure(failure: EmailFailure): Promise<void> {
    // Aqui você poderia:
    // 1. Salvar em uma tabela de logs
    // 2. Enviar alerta para o admin
    // 3. Criar tarefa manual de follow-up

    this.logger.error(
      `Falha permanente ao enviar email ${failure.type} para agendamento ${failure.appointmentId}`,
    );

    // Exemplo: criar nota no agendamento
    await this.prisma.appointment.update({
      where: { id: failure.appointmentId },
      data: {
        notes: {
          set: `[ALERTA] Falha ao enviar email de ${failure.type}. Contatar cliente manualmente.`,
        },
      },
    });
  }
}
```

---

## Validações de Entrada (DTOs)

```typescript
// src/modules/appointments/dto/create-appointment.dto.ts
import {
  IsString,
  IsEmail,
  IsOptional,
  IsDateString,
  IsUUID,
  MinLength,
  MaxLength,
  Matches,
  ValidateIf,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateAppointmentDto {
  @ApiProperty({ example: 'João Silva' })
  @IsString()
  @MinLength(2, { message: 'Nome deve ter pelo menos 2 caracteres' })
  @MaxLength(100, { message: 'Nome deve ter no máximo 100 caracteres' })
  @Transform(({ value }) => value?.trim())
  customerName: string;

  @ApiProperty({ example: 'joao@email.com' })
  @IsEmail({}, { message: 'Email inválido' })
  @Transform(({ value }) => value?.toLowerCase().trim())
  customerEmail: string;

  @ApiProperty({ example: '11999999999', required: false })
  @IsOptional()
  @IsString()
  @Matches(/^[0-9]{10,11}$/, { message: 'Telefone deve ter 10 ou 11 dígitos' })
  customerPhone?: string;

  @ApiProperty({ example: 'uuid-do-servico' })
  @IsUUID('4', { message: 'ID do serviço inválido' })
  serviceId: string;

  @ApiProperty({ example: 'uuid-do-funcionario', required: false })
  @IsOptional()
  @IsUUID('4', { message: 'ID do funcionário inválido' })
  userId?: string;

  @ApiProperty({ example: '2024-01-15T09:00:00' })
  @IsDateString({}, { message: 'Data/hora de início inválida' })
  startTime: string;

  @ApiProperty({ example: '2024-01-15T10:00:00' })
  @IsDateString({}, { message: 'Data/hora de término inválida' })
  endTime: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Observações devem ter no máximo 500 caracteres' })
  notes?: string;
}
```

```typescript
// src/modules/tenants/dto/create-tenant.dto.ts
import {
  IsString,
  IsEmail,
  IsOptional,
  MinLength,
  MaxLength,
  Matches,
  IsTimezone,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateTenantDto {
  @ApiProperty({ example: 'Barbearia do João' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Transform(({ value }) => value?.trim())
  name: string;

  @ApiProperty({ example: 'barbearia-joao' })
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Matches(/^[a-z0-9-]+$/, {
    message: 'Slug deve conter apenas letras minúsculas, números e hífens',
  })
  @Transform(({ value }) => value?.toLowerCase().trim())
  slug: string;

  @ApiProperty({ example: 'contato@barbearia.com' })
  @IsEmail()
  @Transform(({ value }) => value?.toLowerCase().trim())
  email: string;

  @ApiProperty({ example: '11999999999', required: false })
  @IsOptional()
  @IsString()
  @Matches(/^[0-9]{10,11}$/)
  phone?: string;

  @ApiProperty({ example: 'America/Sao_Paulo' })
  @IsString()
  @Matches(/^[A-Za-z_\/]+$/, { message: 'Timezone inválido' })
  timezone: string;
}
```
