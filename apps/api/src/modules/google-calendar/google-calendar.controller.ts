import { Controller, Get, Post, Delete, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { GoogleCalendarService } from './google-calendar.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

@ApiTags('Google Calendar')
@Controller('google-calendar')
export class GoogleCalendarController {
  constructor(private googleCalendarService: GoogleCalendarService) {}

  @Get('status')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Status da integração' })
  async getStatus(@CurrentTenant() tenantId: string) {
    return this.googleCalendarService.getStatus(tenantId);
  }

  @Get('auth')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Iniciar OAuth' })
  async startAuth(@CurrentTenant() tenantId: string, @Res() res: Response) {
    const authUrl = this.googleCalendarService.getAuthUrl(tenantId);
    res.redirect(authUrl);
  }

  @Get('callback')
  @ApiOperation({ summary: 'Callback OAuth' })
  async handleCallback(
    @Query('code') code: string,
    @Query('state') tenantId: string,
    @Res() res: Response,
  ) {
    try {
      await this.googleCalendarService.handleOAuthCallback(code, tenantId);
      res.redirect('/configuracoes/integracoes?success=google');
    } catch {
      res.redirect('/configuracoes/integracoes?error=google');
    }
  }

  @Delete('disconnect')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Desconectar integração' })
  async disconnect(@CurrentTenant() tenantId: string) {
    await this.googleCalendarService.disconnect(tenantId);
    return { success: true };
  }
}
