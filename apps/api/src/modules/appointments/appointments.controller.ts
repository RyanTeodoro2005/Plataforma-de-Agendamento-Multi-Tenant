import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { TenantsService } from '../tenants/tenants.service';

@ApiTags('Appointments')
@Controller('appointments')
export class AppointmentsController {
  constructor(
    private appointmentsService: AppointmentsService,
    private tenantsService: TenantsService,
  ) {}

  @Get()
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar agendamentos' })
  async findAll(
    @CurrentTenant() tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('status') status?: string,
  ) {
    return this.appointmentsService.findAll(tenantId, {
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      status,
    });
  }

  @Get(':id')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buscar agendamento por ID' })
  async findById(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.appointmentsService.findById(tenantId, id);
  }

  @Post()
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar agendamento (interno)' })
  async create(
    @CurrentTenant() tenantId: string,
    @Body() data: {
      customerName: string;
      customerEmail: string;
      customerPhone?: string;
      serviceId: string;
      userId?: string;
      startTime: string;
      notes?: string;
    },
  ) {
    return this.appointmentsService.create(tenantId, data);
  }

  // Rota pública para página de agendamento
  @Post('public/:slug')
  @ApiOperation({ summary: 'Criar agendamento (público)' })
  async createPublic(
    @Param('slug') slug: string,
    @Body() data: {
      customerName: string;
      customerEmail: string;
      customerPhone?: string;
      serviceId: string;
      startTime: string;
      notes?: string;
    },
  ) {
    const tenant = await this.tenantsService.findBySlug(slug);
    return this.appointmentsService.create(tenant.id, data);
  }

  @Patch(':id/cancel')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancelar agendamento' })
  async cancel(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() data: { reason?: string },
  ) {
    return this.appointmentsService.cancel(tenantId, id, data.reason);
  }

  @Patch(':id/complete')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Marcar como concluído' })
  async complete(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.appointmentsService.complete(tenantId, id);
  }

  @Patch(':id/no-show')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Marcar como não compareceu' })
  async markNoShow(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.appointmentsService.markNoShow(tenantId, id);
  }
}
