import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AvailabilityService, TimeSlot } from './availability.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { TenantsService } from '../tenants/tenants.service';

@ApiTags('Availability')
@Controller('availability')
export class AvailabilityController {
  constructor(
    private availabilityService: AvailabilityService,
    private tenantsService: TenantsService,
  ) {}

  // Rota pública para página de agendamento
  @Get('slots/:slug')
  @ApiOperation({ summary: 'Buscar slots disponíveis (público)' })
  async getPublicSlots(
    @Param('slug') slug: string,
    @Query('date') date: string,
    @Query('serviceId') serviceId: string,
  ): Promise<TimeSlot[]> {
    const tenant = await this.tenantsService.findBySlug(slug);
    return this.availabilityService.getAvailableSlots(tenant.id, date, serviceId);
  }

  @Get('business-hours')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buscar horários de funcionamento' })
  async getBusinessHours(@CurrentTenant() tenantId: string) {
    return this.availabilityService.getBusinessHours(tenantId);
  }

  @Post('business-hours')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar horários de funcionamento' })
  async updateBusinessHours(
    @CurrentTenant() tenantId: string,
    @Body() data: { dayOfWeek: number; startTime: string; endTime: string; isEnabled: boolean }[],
  ) {
    return this.availabilityService.updateBusinessHours(tenantId, data);
  }

  @Post('blocked-times')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar bloqueio de horário' })
  async createBlockedTime(
    @CurrentTenant() tenantId: string,
    @Body() data: { startTime: string; endTime: string; reason?: string; isAllDay?: boolean },
  ) {
    return this.availabilityService.createBlockedTime(tenantId, {
      startTime: new Date(data.startTime),
      endTime: new Date(data.endTime),
      reason: data.reason,
      isAllDay: data.isAllDay,
    });
  }

  @Delete('blocked-times/:id')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover bloqueio de horário' })
  async deleteBlockedTime(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.availabilityService.deleteBlockedTime(tenantId, id);
  }
}
