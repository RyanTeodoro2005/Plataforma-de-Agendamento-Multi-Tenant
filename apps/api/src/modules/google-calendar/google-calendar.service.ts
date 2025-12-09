import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';

@Injectable()
export class GoogleCalendarService {
  private readonly logger = new Logger(GoogleCalendarService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  private createOAuth2Client(): OAuth2Client {
    return new google.auth.OAuth2(
      this.configService.get('GOOGLE_CLIENT_ID'),
      this.configService.get('GOOGLE_CLIENT_SECRET'),
      this.configService.get('GOOGLE_REDIRECT_URI'),
    );
  }

  getAuthUrl(tenantId: string): string {
    const oauth2Client = this.createOAuth2Client();

    return oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: [
        'https://www.googleapis.com/auth/calendar',
        'https://www.googleapis.com/auth/calendar.events',
        'https://www.googleapis.com/auth/userinfo.email',
      ],
      state: tenantId,
    });
  }

  async handleOAuthCallback(code: string, tenantId: string): Promise<void> {
    const oauth2Client = this.createOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const { data: userInfo } = await oauth2.userinfo.get();

    await this.prisma.googleCalendarIntegration.upsert({
      where: { tenantId },
      update: {
        googleEmail: userInfo.email!,
        accessToken: tokens.access_token!,
        refreshToken: tokens.refresh_token || undefined,
        tokenExpiresAt: new Date(tokens.expiry_date!),
        syncEnabled: true,
      },
      create: {
        tenantId,
        googleEmail: userInfo.email!,
        accessToken: tokens.access_token!,
        refreshToken: tokens.refresh_token!,
        tokenExpiresAt: new Date(tokens.expiry_date!),
        syncEnabled: true,
      },
    });

    this.logger.log(`Google Calendar conectado para tenant ${tenantId}`);
  }

  async createEvent(appointment: {
    id: string;
    tenantId: string;
    startTime: Date;
    endTime: Date;
    notes?: string | null;
    customer: { name: string; email: string };
    service: { name: string };
    tenant: { name: string; timezone: string };
  }): Promise<string | null> {
    const integration = await this.prisma.googleCalendarIntegration.findUnique({
      where: { tenantId: appointment.tenantId },
    });

    if (!integration || !integration.syncEnabled) {
      return null;
    }

    try {
      const oauth2Client = this.createOAuth2Client();
      oauth2Client.setCredentials({
        access_token: integration.accessToken,
        refresh_token: integration.refreshToken,
      });

      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

      const { data } = await calendar.events.insert({
        calendarId: integration.calendarId,
        requestBody: {
          summary: `${appointment.service.name} - ${appointment.customer.name}`,
          description: `Cliente: ${appointment.customer.name}\nEmail: ${appointment.customer.email}${appointment.notes ? `\n\nObs: ${appointment.notes}` : ''}`,
          start: {
            dateTime: appointment.startTime.toISOString(),
            timeZone: appointment.tenant.timezone,
          },
          end: {
            dateTime: appointment.endTime.toISOString(),
            timeZone: appointment.tenant.timezone,
          },
          attendees: [{ email: appointment.customer.email }],
        },
      });

      await this.prisma.appointment.update({
        where: { id: appointment.id },
        data: { googleEventId: data.id, lastSyncedAt: new Date() },
      });

      this.logger.log(`Evento criado no Google Calendar: ${data.id}`);
      return data.id!;
    } catch (error: any) {
      this.logger.error(`Erro ao criar evento: ${error.message}`);
      return null;
    }
  }

  async deleteEvent(tenantId: string, googleEventId: string): Promise<void> {
    const integration = await this.prisma.googleCalendarIntegration.findUnique({
      where: { tenantId },
    });

    if (!integration) return;

    try {
      const oauth2Client = this.createOAuth2Client();
      oauth2Client.setCredentials({
        access_token: integration.accessToken,
        refresh_token: integration.refreshToken,
      });

      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

      await calendar.events.delete({
        calendarId: integration.calendarId,
        eventId: googleEventId,
      });

      this.logger.log(`Evento removido: ${googleEventId}`);
    } catch (error: any) {
      this.logger.error(`Erro ao deletar evento: ${error.message}`);
    }
  }

  async disconnect(tenantId: string): Promise<void> {
    await this.prisma.googleCalendarIntegration.delete({
      where: { tenantId },
    });
    this.logger.log(`Google Calendar desconectado para tenant ${tenantId}`);
  }

  async getStatus(tenantId: string) {
    const integration = await this.prisma.googleCalendarIntegration.findUnique({
      where: { tenantId },
      select: { googleEmail: true, syncEnabled: true, lastSyncAt: true },
    });

    return { connected: !!integration, ...integration };
  }
}
