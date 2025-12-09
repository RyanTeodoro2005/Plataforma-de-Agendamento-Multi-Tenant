import { Injectable, Logger } from '@nestjs/common';
import { EmailService } from './email.service';
import { format } from 'date-fns';
import { utcToZonedTime } from 'date-fns-tz';
import { ptBR } from 'date-fns/locale';

interface AppointmentData {
  id: string;
  startTime: Date;
  endTime: Date;
  notes?: string | null;
  customer: { name: string; email: string };
  service: { name: string };
  tenant: { name: string; timezone: string; phone?: string | null };
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private emailService: EmailService) {}

  async sendConfirmation(appointment: AppointmentData): Promise<void> {
    const { customer, service, tenant } = appointment;
    const zonedTime = utcToZonedTime(appointment.startTime, tenant.timezone);
    
    const formattedDate = format(zonedTime, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR });
    const formattedTime = format(zonedTime, 'HH:mm');

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: #f8fafc; border-radius: 12px; padding: 32px;">
    <h1 style="color: #16a34a; margin: 0 0 24px;">✅ Agendamento Confirmado</h1>
    
    <p style="color: #374151; font-size: 16px;">Olá <strong>${customer.name}</strong>,</p>
    <p style="color: #374151; font-size: 16px;">Seu agendamento foi confirmado com sucesso!</p>
    
    <div style="background: white; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <p style="margin: 0 0 12px;"><strong>Serviço:</strong> ${service.name}</p>
      <p style="margin: 0 0 12px;"><strong>Data:</strong> ${formattedDate}</p>
      <p style="margin: 0;"><strong>Horário:</strong> ${formattedTime}</p>
    </div>
    
    <p style="color: #6b7280; font-size: 14px;">
      ${tenant.name}${tenant.phone ? ` • ${tenant.phone}` : ''}
    </p>
  </div>
</body>
</html>`;

    await this.emailService.send({
      to: customer.email,
      subject: `Agendamento Confirmado - ${service.name}`,
      html,
    });

    this.logger.log(`Confirmação enviada para ${customer.email}`);
  }

  async sendCancellation(appointment: AppointmentData, reason?: string): Promise<void> {
    const { customer, service, tenant } = appointment;
    const zonedTime = utcToZonedTime(appointment.startTime, tenant.timezone);
    const formattedDateTime = format(zonedTime, "dd/MM/yyyy 'às' HH:mm");

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: #fef2f2; border-radius: 12px; padding: 32px;">
    <h1 style="color: #dc2626; margin: 0 0 24px;">❌ Agendamento Cancelado</h1>
    
    <p style="color: #374151; font-size: 16px;">Olá <strong>${customer.name}</strong>,</p>
    <p style="color: #374151; font-size: 16px;">Seu agendamento foi cancelado.</p>
    
    <div style="background: white; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <p style="margin: 0 0 12px;"><strong>Serviço:</strong> ${service.name}</p>
      <p style="margin: 0;"><strong>Data/Hora:</strong> ${formattedDateTime}</p>
      ${reason ? `<p style="margin: 12px 0 0;"><strong>Motivo:</strong> ${reason}</p>` : ''}
    </div>
    
    <p style="color: #6b7280; font-size: 14px;">
      Para reagendar, acesse nosso site ou entre em contato.<br/>
      ${tenant.name}
    </p>
  </div>
</body>
</html>`;

    await this.emailService.send({
      to: customer.email,
      subject: `Agendamento Cancelado - ${service.name}`,
      html,
    });

    this.logger.log(`Cancelamento enviado para ${customer.email}`);
  }

  async sendReminder(appointment: AppointmentData, hoursUntil: number): Promise<void> {
    const { customer, service, tenant } = appointment;
    const zonedTime = utcToZonedTime(appointment.startTime, tenant.timezone);
    
    const formattedDate = format(zonedTime, "EEEE, dd 'de' MMMM", { locale: ptBR });
    const formattedTime = format(zonedTime, 'HH:mm');

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: #eff6ff; border-radius: 12px; padding: 32px;">
    <h1 style="color: #2563eb; margin: 0 0 24px;">⏰ Lembrete de Agendamento</h1>
    
    <p style="color: #374151; font-size: 16px;">Olá <strong>${customer.name}</strong>,</p>
    <p style="color: #374151; font-size: 16px;">
      Seu agendamento é em <strong>${hoursUntil} horas</strong>!
    </p>
    
    <div style="background: white; border-radius: 8px; padding: 20px; margin: 24px 0; text-align: center;">
      <p style="color: #2563eb; font-size: 14px; margin: 0 0 8px;">${formattedDate}</p>
      <p style="color: #1e40af; font-size: 32px; font-weight: bold; margin: 0;">${formattedTime}</p>
      <p style="color: #374151; font-size: 16px; margin: 16px 0 0;">${service.name}</p>
    </div>
    
    <p style="color: #6b7280; font-size: 14px; text-align: center;">
      ${tenant.name}${tenant.phone ? ` • ${tenant.phone}` : ''}
    </p>
  </div>
</body>
</html>`;

    await this.emailService.send({
      to: customer.email,
      subject: `Lembrete: ${service.name} em ${hoursUntil}h`,
      html,
    });

    this.logger.log(`Lembrete enviado para ${customer.email}`);
  }
}
