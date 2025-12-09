# Sistema de Notificações

## Arquitetura

```
Evento (agendamento criado/cancelado)
         ↓
  NotificationsService
         ↓
    EmailService (Resend)
         ↓
  BullMQ Queue (para lembretes agendados)
         ↓
    ReminderProcessor
```

---

## Configuração do Resend

```typescript
// src/modules/notifications/email.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private resend: Resend;

  constructor(private configService: ConfigService) {
    this.resend = new Resend(this.configService.get('RESEND_API_KEY'));
  }

  async send(options: {
    to: string;
    subject: string;
    html: string;
    from?: string;
  }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const { data, error } = await this.resend.emails.send({
        from: options.from || this.configService.get('EMAIL_FROM'),
        to: options.to,
        subject: options.subject,
        html: options.html,
      });

      if (error) {
        this.logger.error(`Falha ao enviar email: ${error.message}`);
        return { success: false, error: error.message };
      }

      this.logger.log(`Email enviado: ${data.id}`);
      return { success: true, messageId: data.id };
    } catch (error) {
      this.logger.error(`Erro ao enviar email: ${error.message}`);
      return { success: false, error: error.message };
    }
  }
}
```

---

## Templates de Email

```typescript
// src/modules/notifications/templates/confirmation.template.ts
import { TimezoneUtils } from '@shared/utils/timezone';

interface ConfirmationData {
  customerName: string;
  serviceName: string;
  startTime: Date;
  endTime: Date;
  tenantName: string;
  tenantTimezone: string;
  tenantPhone?: string;
  notes?: string;
}

export function confirmationTemplate(data: ConfirmationData): string {
  const formattedDate = TimezoneUtils.formatInTimezone(
    data.startTime,
    data.tenantTimezone,
    "EEEE, dd 'de' MMMM 'de' yyyy",
  );
  
  const formattedTime = TimezoneUtils.formatInTimezone(
    data.startTime,
    data.tenantTimezone,
    'HH:mm',
  );

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirmação de Agendamento</title>
</head>
<body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f4f4f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <tr>
      <td style="background-color: #ffffff; border-radius: 12px; padding: 40px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
        
        <!-- Header -->
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="text-align: center; padding-bottom: 30px;">
              <h1 style="color: #18181b; margin: 0; font-size: 24px;">✅ Agendamento Confirmado</h1>
            </td>
          </tr>
        </table>

        <!-- Greeting -->
        <p style="color: #3f3f46; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
          Olá <strong>${data.customerName}</strong>,
        </p>
        <p style="color: #3f3f46; font-size: 16px; line-height: 1.6; margin: 0 0 30px;">
          Seu agendamento foi confirmado com sucesso!
        </p>

        <!-- Appointment Details -->
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5; border-radius: 8px; padding: 24px; margin-bottom: 30px;">
          <tr>
            <td>
              <p style="color: #71717a; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 8px;">Serviço</p>
              <p style="color: #18181b; font-size: 18px; font-weight: 600; margin: 0 0 20px;">${data.serviceName}</p>
              
              <p style="color: #71717a; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 8px;">Data</p>
              <p style="color: #18181b; font-size: 18px; font-weight: 600; margin: 0 0 20px;">${formattedDate}</p>
              
              <p style="color: #71717a; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 8px;">Horário</p>
              <p style="color: #18181b; font-size: 18px; font-weight: 600; margin: 0;">${formattedTime}</p>
            </td>
          </tr>
        </table>

        <!-- Business Info -->
        <table width="100%" cellpadding="0" cellspacing="0" style="border-top: 1px solid #e4e4e7; padding-top: 20px;">
          <tr>
            <td>
              <p style="color: #71717a; font-size: 14px; margin: 0 0 8px;">
                <strong>${data.tenantName}</strong>
              </p>
              ${data.tenantPhone ? `<p style="color: #71717a; font-size: 14px; margin: 0;">📞 ${data.tenantPhone}</p>` : ''}
            </td>
          </tr>
        </table>

        ${data.notes ? `
        <!-- Notes -->
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 20px;">
          <tr>
            <td style="background-color: #fef3c7; border-radius: 8px; padding: 16px;">
              <p style="color: #92400e; font-size: 14px; margin: 0;">
                <strong>📝 Observações:</strong> ${data.notes}
              </p>
            </td>
          </tr>
        </table>
        ` : ''}

        <!-- Footer -->
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 30px;">
          <tr>
            <td style="text-align: center;">
              <p style="color: #a1a1aa; font-size: 12px; margin: 0;">
                Se precisar cancelar ou reagendar, entre em contato conosco.
              </p>
            </td>
          </tr>
        </table>

      </td>
    </tr>
  </table>
</body>
</html>
  `;
}
```

```typescript
// src/modules/notifications/templates/reminder.template.ts
import { TimezoneUtils } from '@shared/utils/timezone';

interface ReminderData {
  customerName: string;
  serviceName: string;
  startTime: Date;
  tenantName: string;
  tenantTimezone: string;
  tenantPhone?: string;
  hoursUntil: number;
}

export function reminderTemplate(data: ReminderData): string {
  const formattedDate = TimezoneUtils.formatInTimezone(
    data.startTime,
    data.tenantTimezone,
    "EEEE, dd 'de' MMMM",
  );
  
  const formattedTime = TimezoneUtils.formatInTimezone(
    data.startTime,
    data.tenantTimezone,
    'HH:mm',
  );

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f4f4f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <tr>
      <td style="background-color: #ffffff; border-radius: 12px; padding: 40px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
        
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="text-align: center; padding-bottom: 30px;">
              <h1 style="color: #18181b; margin: 0; font-size: 24px;">⏰ Lembrete de Agendamento</h1>
            </td>
          </tr>
        </table>

        <p style="color: #3f3f46; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
          Olá <strong>${data.customerName}</strong>,
        </p>
        <p style="color: #3f3f46; font-size: 16px; line-height: 1.6; margin: 0 0 30px;">
          Este é um lembrete do seu agendamento em <strong>${data.hoursUntil} horas</strong>.
        </p>

        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #dbeafe; border-radius: 8px; padding: 24px; margin-bottom: 30px;">
          <tr>
            <td style="text-align: center;">
              <p style="color: #1e40af; font-size: 14px; margin: 0 0 8px;">📅 ${formattedDate}</p>
              <p style="color: #1e40af; font-size: 28px; font-weight: 700; margin: 0;">${formattedTime}</p>
              <p style="color: #1e40af; font-size: 16px; margin: 16px 0 0;">${data.serviceName}</p>
            </td>
          </tr>
        </table>

        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="text-align: center;">
              <p style="color: #71717a; font-size: 14px; margin: 0;">
                ${data.tenantName}
                ${data.tenantPhone ? ` • 📞 ${data.tenantPhone}` : ''}
              </p>
            </td>
          </tr>
        </table>

      </td>
    </tr>
  </table>
</body>
</html>
  `;
}
```

```typescript
// src/modules/notifications/templates/cancellation.template.ts
import { TimezoneUtils } from '@shared/utils/timezone';

interface CancellationData {
  customerName: string;
  serviceName: string;
  startTime: Date;
  tenantName: string;
  tenantTimezone: string;
  reason?: string;
}

export function cancellationTemplate(data: CancellationData): string {
  const formattedDate = TimezoneUtils.formatInTimezone(
    data.startTime,
    data.tenantTimezone,
    "dd/MM/yyyy 'às' HH:mm",
  );

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f4f4f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <tr>
      <td style="background-color: #ffffff; border-radius: 12px; padding: 40px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
        
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="text-align: center; padding-bottom: 30px;">
              <h1 style="color: #dc2626; margin: 0; font-size: 24px;">❌ Agendamento Cancelado</h1>
            </td>
          </tr>
        </table>

        <p style="color: #3f3f46; font-size: 16px; line-height: 1.6; margin: 0 0 20px;">
          Olá <strong>${data.customerName}</strong>,
        </p>
        <p style="color: #3f3f46; font-size: 16px; line-height: 1.6; margin: 0 0 30px;">
          Seu agendamento foi cancelado.
        </p>

        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fee2e2; border-radius: 8px; padding: 24px; margin-bottom: 30px;">
          <tr>
            <td>
              <p style="color: #991b1b; font-size: 14px; margin: 0 0 8px;"><strong>Serviço:</strong> ${data.serviceName}</p>
              <p style="color: #991b1b; font-size: 14px; margin: 0;"><strong>Data/Hora:</strong> ${formattedDate}</p>
              ${data.reason ? `<p style="color: #991b1b; font-size: 14px; margin: 16px 0 0;"><strong>Motivo:</strong> ${data.reason}</p>` : ''}
            </td>
          </tr>
        </table>

        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="text-align: center;">
              <p style="color: #71717a; font-size: 14px; margin: 0;">
                Para reagendar, acesse nosso site ou entre em contato.
              </p>
              <p style="color: #71717a; font-size: 14px; margin: 8px 0 0;">
                ${data.tenantName}
              </p>
            </td>
          </tr>
        </table>

      </td>
    </tr>
  </table>
</body>
</html>
  `;
}
```

---

## Serviço de Notificações

```typescript
// src/modules/notifications/notifications.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { EmailService } from './email.service';
import { confirmationTemplate } from './templates/confirmation.template';
import { reminderTemplate } from './templates/reminder.template';
import { cancellationTemplate } from './templates/cancellation.template';
import { PrismaService } from '../../database/prisma.service';
import { addHours, differenceInMilliseconds } from 'date-fns';

type AppointmentWithRelations = {
  id: string;
  startTime: Date;
  endTime: Date;
  notes?: string;
  customer: { name: string; email: string };
  service: { name: string };
  tenant: { name: string; timezone: string; phone?: string; settings?: { reminderHoursBefore: number } };
};

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private emailService: EmailService,
    private prisma: PrismaService,
    @InjectQueue('reminders') private reminderQueue: Queue,
  ) {}

  async sendConfirmation(appointment: AppointmentWithRelations): Promise<void> {
    const html = confirmationTemplate({
      customerName: appointment.customer.name,
      serviceName: appointment.service.name,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
      tenantName: appointment.tenant.name,
      tenantTimezone: appointment.tenant.timezone,
      tenantPhone: appointment.tenant.phone,
      notes: appointment.notes,
    });

    await this.emailService.send({
      to: appointment.customer.email,
      subject: `Agendamento Confirmado - ${appointment.service.name}`,
      html,
    });

    // Agendar lembrete
    await this.scheduleReminder(appointment);
  }

  async sendCancellation(
    appointment: AppointmentWithRelations,
    reason?: string,
  ): Promise<void> {
    const html = cancellationTemplate({
      customerName: appointment.customer.name,
      serviceName: appointment.service.name,
      startTime: appointment.startTime,
      tenantName: appointment.tenant.name,
      tenantTimezone: appointment.tenant.timezone,
      reason,
    });

    await this.emailService.send({
      to: appointment.customer.email,
      subject: `Agendamento Cancelado - ${appointment.service.name}`,
      html,
    });

    // Remover lembrete agendado
    await this.cancelScheduledReminder(appointment.id);
  }

  async sendReschedule(appointment: AppointmentWithRelations): Promise<void> {
    // Cancelar lembrete antigo
    await this.cancelScheduledReminder(appointment.id);

    // Enviar confirmação com novos dados
    await this.sendConfirmation(appointment);
  }

  private async scheduleReminder(appointment: AppointmentWithRelations): Promise<void> {
    const hoursBeforeReminder = appointment.tenant.settings?.reminderHoursBefore || 24;
    const reminderTime = addHours(appointment.startTime, -hoursBeforeReminder);
    const delay = differenceInMilliseconds(reminderTime, new Date());

    if (delay <= 0) {
      this.logger.log(`Lembrete não agendado - horário já passou: ${appointment.id}`);
      return;
    }

    await this.reminderQueue.add(
      'send-reminder',
      {
        appointmentId: appointment.id,
        hoursUntil: hoursBeforeReminder,
      },
      {
        delay,
        jobId: `reminder-${appointment.id}`,
        removeOnComplete: true,
      },
    );

    this.logger.log(`Lembrete agendado para ${reminderTime.toISOString()}: ${appointment.id}`);
  }

  private async cancelScheduledReminder(appointmentId: string): Promise<void> {
    const job = await this.reminderQueue.getJob(`reminder-${appointmentId}`);
    if (job) {
      await job.remove();
      this.logger.log(`Lembrete cancelado: ${appointmentId}`);
    }
  }
}
```

---

## Processador de Lembretes (BullMQ)

```typescript
// src/modules/notifications/jobs/reminder.processor.ts
import { Processor, Process } from '@nestjs/bull';
import { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { EmailService } from '../email.service';
import { reminderTemplate } from '../templates/reminder.template';

interface ReminderJobData {
  appointmentId: string;
  hoursUntil: number;
}

@Processor('reminders')
export class ReminderProcessor {
  private readonly logger = new Logger(ReminderProcessor.name);

  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
  ) {}

  @Process('send-reminder')
  async handleReminder(job: Job<ReminderJobData>): Promise<void> {
    const { appointmentId, hoursUntil } = job.data;

    this.logger.log(`Processando lembrete: ${appointmentId}`);

    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        customer: true,
        service: true,
        tenant: true,
      },
    });

    if (!appointment) {
      this.logger.warn(`Agendamento não encontrado: ${appointmentId}`);
      return;
    }

    // Não enviar se foi cancelado
    if (appointment.status === 'CANCELLED') {
      this.logger.log(`Agendamento cancelado, lembrete ignorado: ${appointmentId}`);
      return;
    }

    const html = reminderTemplate({
      customerName: appointment.customer.name,
      serviceName: appointment.service.name,
      startTime: appointment.startTime,
      tenantName: appointment.tenant.name,
      tenantTimezone: appointment.tenant.timezone,
      tenantPhone: appointment.tenant.phone,
      hoursUntil,
    });

    await this.emailService.send({
      to: appointment.customer.email,
      subject: `Lembrete: ${appointment.service.name} em ${hoursUntil}h`,
      html,
    });

    this.logger.log(`Lembrete enviado: ${appointmentId}`);
  }
}
```

---

## Módulo de Notificações

```typescript
// src/modules/notifications/notifications.module.ts
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { NotificationsService } from './notifications.service';
import { EmailService } from './email.service';
import { ReminderProcessor } from './jobs/reminder.processor';
import { PrismaModule } from '../../database/prisma.module';

@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({
      name: 'reminders',
    }),
  ],
  providers: [NotificationsService, EmailService, ReminderProcessor],
  exports: [NotificationsService],
})
export class NotificationsModule {}
```
