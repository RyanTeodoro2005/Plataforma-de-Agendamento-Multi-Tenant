# Integração Google Calendar

## Visão Geral

Sincronização **bidirecional**:
1. **Sistema → Google**: Agendamento criado/atualizado/cancelado no sistema sincroniza com Google Calendar
2. **Google → Sistema**: Eventos criados/modificados no Google Calendar sincronizam com o sistema

---

## Configuração OAuth2

### 1. Google Cloud Console

1. Acesse [Google Cloud Console](https://console.cloud.google.com/)
2. Crie um projeto ou selecione existente
3. Ative a **Google Calendar API**
4. Configure a tela de consentimento OAuth
5. Crie credenciais OAuth 2.0:
   - Tipo: Aplicativo da Web
   - URIs de redirecionamento autorizados:
     - `http://localhost:3000/api/auth/callback/google` (dev)
     - `https://seudominio.com/api/auth/callback/google` (prod)

### 2. Escopos Necessários

```
https://www.googleapis.com/auth/calendar
https://www.googleapis.com/auth/calendar.events
```

---

## Serviço de Integração

```typescript
// src/modules/google-calendar/google-calendar.service.ts
import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { google, calendar_v3 } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { TimezoneUtils } from '@shared/utils/timezone';
import { addMinutes } from 'date-fns';

interface AppointmentWithRelations {
  id: string;
  tenantId: string;
  startTime: Date;
  endTime: Date;
  notes?: string;
  googleEventId?: string;
  customer: { name: string; email: string };
  service: { name: string; durationMinutes: number };
  tenant: { name: string; timezone: string };
}

@Injectable()
export class GoogleCalendarService {
  private readonly logger = new Logger(GoogleCalendarService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  /**
   * Cria cliente OAuth2 configurado
   */
  private createOAuth2Client(): OAuth2Client {
    return new google.auth.OAuth2(
      this.configService.get('GOOGLE_CLIENT_ID'),
      this.configService.get('GOOGLE_CLIENT_SECRET'),
      this.configService.get('GOOGLE_REDIRECT_URI'),
    );
  }

  /**
   * Gera URL de autorização para o tenant conectar sua conta Google
   */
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
      state: tenantId, // Para identificar o tenant no callback
    });
  }

  /**
   * Processa callback OAuth e salva tokens
   */
  async handleOAuthCallback(code: string, tenantId: string): Promise<void> {
    const oauth2Client = this.createOAuth2Client();

    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Obter email da conta Google
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const { data: userInfo } = await oauth2.userinfo.get();

    // Salvar integração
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

  /**
   * Obtém cliente Calendar autenticado para um tenant
   */
  private async getCalendarClient(tenantId: string): Promise<calendar_v3.Calendar | null> {
    const integration = await this.prisma.googleCalendarIntegration.findUnique({
      where: { tenantId },
    });

    if (!integration || !integration.syncEnabled) {
      return null;
    }

    const oauth2Client = this.createOAuth2Client();
    oauth2Client.setCredentials({
      access_token: integration.accessToken,
      refresh_token: integration.refreshToken,
      expiry_date: integration.tokenExpiresAt.getTime(),
    });

    // Verificar se token expirou e renovar
    if (integration.tokenExpiresAt < new Date()) {
      try {
        const { credentials } = await oauth2Client.refreshAccessToken();
        
        await this.prisma.googleCalendarIntegration.update({
          where: { tenantId },
          data: {
            accessToken: credentials.access_token!,
            tokenExpiresAt: new Date(credentials.expiry_date!),
          },
        });

        oauth2Client.setCredentials(credentials);
      } catch (error) {
        this.logger.error(`Falha ao renovar token: ${error.message}`);
        
        // Desabilitar integração se refresh falhar
        await this.prisma.googleCalendarIntegration.update({
          where: { tenantId },
          data: { syncEnabled: false },
        });
        
        return null;
      }
    }

    return google.calendar({ version: 'v3', auth: oauth2Client });
  }

  /**
   * Cria evento no Google Calendar
   */
  async createEvent(appointment: AppointmentWithRelations): Promise<string | null> {
    const calendar = await this.getCalendarClient(appointment.tenantId);
    if (!calendar) return null;

    const integration = await this.prisma.googleCalendarIntegration.findUnique({
      where: { tenantId: appointment.tenantId },
    });

    try {
      const event: calendar_v3.Schema$Event = {
        summary: `${appointment.service.name} - ${appointment.customer.name}`,
        description: this.buildEventDescription(appointment),
        start: {
          dateTime: appointment.startTime.toISOString(),
          timeZone: appointment.tenant.timezone,
        },
        end: {
          dateTime: appointment.endTime.toISOString(),
          timeZone: appointment.tenant.timezone,
        },
        attendees: [
          { email: appointment.customer.email },
        ],
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 24 * 60 },
            { method: 'popup', minutes: 60 },
          ],
        },
        // Metadados para identificar origem
        extendedProperties: {
          private: {
            appointmentId: appointment.id,
            tenantId: appointment.tenantId,
            source: 'scheduling-platform',
          },
        },
      };

      const { data } = await calendar.events.insert({
        calendarId: integration!.calendarId,
        requestBody: event,
        sendUpdates: 'all',
      });

      // Salvar ID do evento no agendamento
      await this.prisma.appointment.update({
        where: { id: appointment.id },
        data: {
          googleEventId: data.id,
          lastSyncedAt: new Date(),
        },
      });

      this.logger.log(`Evento criado no Google Calendar: ${data.id}`);
      return data.id!;
    } catch (error) {
      this.logger.error(`Erro ao criar evento: ${error.message}`);
      return null;
    }
  }

  /**
   * Atualiza evento no Google Calendar
   */
  async updateEvent(appointment: AppointmentWithRelations): Promise<void> {
    if (!appointment.googleEventId) return;

    const calendar = await this.getCalendarClient(appointment.tenantId);
    if (!calendar) return;

    const integration = await this.prisma.googleCalendarIntegration.findUnique({
      where: { tenantId: appointment.tenantId },
    });

    try {
      await calendar.events.patch({
        calendarId: integration!.calendarId,
        eventId: appointment.googleEventId,
        requestBody: {
          summary: `${appointment.service.name} - ${appointment.customer.name}`,
          description: this.buildEventDescription(appointment),
          start: {
            dateTime: appointment.startTime.toISOString(),
            timeZone: appointment.tenant.timezone,
          },
          end: {
            dateTime: appointment.endTime.toISOString(),
            timeZone: appointment.tenant.timezone,
          },
        },
        sendUpdates: 'all',
      });

      await this.prisma.appointment.update({
        where: { id: appointment.id },
        data: { lastSyncedAt: new Date() },
      });

      this.logger.log(`Evento atualizado: ${appointment.googleEventId}`);
    } catch (error) {
      this.logger.error(`Erro ao atualizar evento: ${error.message}`);
    }
  }

  /**
   * Remove evento do Google Calendar
   */
  async deleteEvent(tenantId: string, googleEventId: string): Promise<void> {
    const calendar = await this.getCalendarClient(tenantId);
    if (!calendar) return;

    const integration = await this.prisma.googleCalendarIntegration.findUnique({
      where: { tenantId },
    });

    try {
      await calendar.events.delete({
        calendarId: integration!.calendarId,
        eventId: googleEventId,
        sendUpdates: 'all',
      });

      this.logger.log(`Evento removido: ${googleEventId}`);
    } catch (error) {
      // Ignorar se evento já foi deletado
      if (error.code !== 410) {
        this.logger.error(`Erro ao deletar evento: ${error.message}`);
      }
    }
  }

  /**
   * Sincronização incremental do Google Calendar → Sistema
   */
  async syncFromGoogle(tenantId: string): Promise<void> {
    const calendar = await this.getCalendarClient(tenantId);
    if (!calendar) return;

    const integration = await this.prisma.googleCalendarIntegration.findUnique({
      where: { tenantId },
    });

    try {
      const params: calendar_v3.Params$Resource$Events$List = {
        calendarId: integration!.calendarId,
        singleEvents: true,
        orderBy: 'startTime',
        timeMin: new Date().toISOString(),
      };

      // Usar syncToken para sync incremental se disponível
      if (integration!.syncToken) {
        params.syncToken = integration!.syncToken;
      } else {
        // Primeira sync: últimos 30 dias + próximos 90 dias
        params.timeMin = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        params.timeMax = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
      }

      const { data } = await calendar.events.list(params);

      for (const event of data.items || []) {
        await this.processGoogleEvent(tenantId, event);
      }

      // Salvar novo syncToken
      if (data.nextSyncToken) {
        await this.prisma.googleCalendarIntegration.update({
          where: { tenantId },
          data: {
            syncToken: data.nextSyncToken,
            lastSyncAt: new Date(),
          },
        });
      }

      this.logger.log(`Sync concluída para tenant ${tenantId}: ${data.items?.length || 0} eventos`);
    } catch (error) {
      // Se syncToken expirou, fazer full sync
      if (error.code === 410) {
        await this.prisma.googleCalendarIntegration.update({
          where: { tenantId },
          data: { syncToken: null },
        });
        return this.syncFromGoogle(tenantId);
      }
      
      this.logger.error(`Erro na sync: ${error.message}`);
    }
  }

  /**
   * Processa evento vindo do Google Calendar
   */
  private async processGoogleEvent(
    tenantId: string,
    event: calendar_v3.Schema$Event,
  ): Promise<void> {
    // Ignorar eventos criados pelo próprio sistema
    if (event.extendedProperties?.private?.source === 'scheduling-platform') {
      return;
    }

    // Verificar se já existe agendamento vinculado
    const existingAppointment = await this.prisma.appointment.findFirst({
      where: { tenantId, googleEventId: event.id },
    });

    // Evento cancelado no Google
    if (event.status === 'cancelled') {
      if (existingAppointment) {
        await this.prisma.appointment.update({
          where: { id: existingAppointment.id },
          data: {
            status: 'CANCELLED',
            cancelledAt: new Date(),
            cancelReason: 'Cancelado via Google Calendar',
          },
        });
      }
      return;
    }

    // Evento novo do Google - criar bloqueio de horário
    if (!existingAppointment && event.start?.dateTime && event.end?.dateTime) {
      // Criar como BlockedTime (não como Appointment, pois não temos dados do cliente)
      await this.prisma.blockedTime.upsert({
        where: {
          id: `google-${event.id}`,
        },
        update: {
          startTime: new Date(event.start.dateTime),
          endTime: new Date(event.end.dateTime),
          reason: event.summary || 'Evento do Google Calendar',
        },
        create: {
          id: `google-${event.id}`,
          tenantId,
          startTime: new Date(event.start.dateTime),
          endTime: new Date(event.end.dateTime),
          reason: event.summary || 'Evento do Google Calendar',
        },
      });
    }
  }

  private buildEventDescription(appointment: AppointmentWithRelations): string {
    let description = `Serviço: ${appointment.service.name}\n`;
    description += `Cliente: ${appointment.customer.name}\n`;
    description += `Email: ${appointment.customer.email}\n`;
    
    if (appointment.notes) {
      description += `\nObservações: ${appointment.notes}`;
    }

    description += `\n\n---\nAgendado via ${appointment.tenant.name}`;
    
    return description;
  }

  /**
   * Desconecta integração
   */
  async disconnect(tenantId: string): Promise<void> {
    await this.prisma.googleCalendarIntegration.delete({
      where: { tenantId },
    });

    this.logger.log(`Google Calendar desconectado para tenant ${tenantId}`);
  }
}
```

---

## Controller

```typescript
// src/modules/google-calendar/google-calendar.controller.ts
import { Controller, Get, Post, Delete, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { GoogleCalendarService } from './google-calendar.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { PrismaService } from '../../database/prisma.service';

@ApiTags('Google Calendar')
@Controller('google-calendar')
export class GoogleCalendarController {
  constructor(
    private googleCalendarService: GoogleCalendarService,
    private prisma: PrismaService,
  ) {}

  @Get('status')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiOperation({ summary: 'Verifica status da integração' })
  async getStatus(@CurrentTenant() tenantId: string) {
    const integration = await this.prisma.googleCalendarIntegration.findUnique({
      where: { tenantId },
      select: {
        googleEmail: true,
        syncEnabled: true,
        lastSyncAt: true,
      },
    });

    return {
      connected: !!integration,
      ...integration,
    };
  }

  @Get('auth')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiOperation({ summary: 'Inicia fluxo OAuth' })
  async startAuth(@CurrentTenant() tenantId: string, @Res() res: Response) {
    const authUrl = this.googleCalendarService.getAuthUrl(tenantId);
    res.redirect(authUrl);
  }

  @Get('callback')
  @ApiOperation({ summary: 'Callback OAuth do Google' })
  async handleCallback(
    @Query('code') code: string,
    @Query('state') tenantId: string,
    @Res() res: Response,
  ) {
    try {
      await this.googleCalendarService.handleOAuthCallback(code, tenantId);
      res.redirect('/configuracoes/integracoes?success=google');
    } catch (error) {
      res.redirect('/configuracoes/integracoes?error=google');
    }
  }

  @Post('sync')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiOperation({ summary: 'Força sincronização manual' })
  async forceSync(@CurrentTenant() tenantId: string) {
    await this.googleCalendarService.syncFromGoogle(tenantId);
    return { success: true };
  }

  @Delete('disconnect')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiOperation({ summary: 'Desconecta integração' })
  async disconnect(@CurrentTenant() tenantId: string) {
    await this.googleCalendarService.disconnect(tenantId);
    return { success: true };
  }
}
```

---

## Job de Sincronização Periódica

```typescript
// src/modules/google-calendar/sync.processor.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../database/prisma.service';
import { GoogleCalendarService } from './google-calendar.service';

@Injectable()
export class GoogleCalendarSyncJob {
  private readonly logger = new Logger(GoogleCalendarSyncJob.name);

  constructor(
    private prisma: PrismaService,
    private googleCalendarService: GoogleCalendarService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async syncAllTenants() {
    this.logger.log('Iniciando sync de todos os tenants...');

    const integrations = await this.prisma.googleCalendarIntegration.findMany({
      where: { syncEnabled: true },
      select: { tenantId: true },
    });

    for (const { tenantId } of integrations) {
      try {
        await this.googleCalendarService.syncFromGoogle(tenantId);
      } catch (error) {
        this.logger.error(`Erro sync tenant ${tenantId}: ${error.message}`);
      }
    }

    this.logger.log(`Sync concluída: ${integrations.length} tenants`);
  }
}
```

---

## Tratamento de Conflitos

```typescript
// src/modules/google-calendar/conflict-resolver.ts
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

export enum ConflictResolution {
  KEEP_LOCAL = 'keep_local',      // Manter versão do sistema
  KEEP_REMOTE = 'keep_remote',    // Manter versão do Google
  MERGE = 'merge',                // Tentar mesclar
}

@Injectable()
export class ConflictResolver {
  private readonly logger = new Logger(ConflictResolver.name);

  constructor(private prisma: PrismaService) {}

  async resolveConflict(
    appointmentId: string,
    googleEvent: any,
    resolution: ConflictResolution,
  ): Promise<void> {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) return;

    switch (resolution) {
      case ConflictResolution.KEEP_LOCAL:
        // Atualizar Google com dados locais
        // (chamado pelo GoogleCalendarService.updateEvent)
        break;

      case ConflictResolution.KEEP_REMOTE:
        // Atualizar local com dados do Google
        await this.prisma.appointment.update({
          where: { id: appointmentId },
          data: {
            startTime: new Date(googleEvent.start.dateTime),
            endTime: new Date(googleEvent.end.dateTime),
            lastSyncedAt: new Date(),
          },
        });
        break;

      case ConflictResolution.MERGE:
        // Lógica de merge: manter horário mais recente
        const localUpdated = appointment.updatedAt;
        const googleUpdated = new Date(googleEvent.updated);

        if (googleUpdated > localUpdated) {
          await this.prisma.appointment.update({
            where: { id: appointmentId },
            data: {
              startTime: new Date(googleEvent.start.dateTime),
              endTime: new Date(googleEvent.end.dateTime),
              lastSyncedAt: new Date(),
            },
          });
        }
        break;
    }
  }
}
```
