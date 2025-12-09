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
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await this.resend.emails.send({
        from: this.configService.get('EMAIL_FROM') || 'noreply@example.com',
        to: options.to,
        subject: options.subject,
        html: options.html,
      });

      if (error) {
        this.logger.error(`Falha ao enviar email: ${error.message}`);
        return { success: false, error: error.message };
      }

      this.logger.log(`Email enviado para ${options.to}`);
      return { success: true };
    } catch (error: any) {
      this.logger.error(`Erro ao enviar email: ${error.message}`);
      return { success: false, error: error.message };
    }
  }
}
