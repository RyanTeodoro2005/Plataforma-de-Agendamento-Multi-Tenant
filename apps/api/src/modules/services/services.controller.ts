import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ServicesService } from './services.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

@ApiTags('Services')
@Controller('services')
@UseGuards(AuthGuard, TenantGuard)
@ApiBearerAuth()
export class ServicesController {
  constructor(private servicesService: ServicesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar serviços' })
  async findAll(@CurrentTenant() tenantId: string) {
    return this.servicesService.findAll(tenantId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar serviço por ID' })
  async findById(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.servicesService.findById(tenantId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Criar serviço' })
  async create(
    @CurrentTenant() tenantId: string,
    @Body() data: { name: string; description?: string; durationMinutes: number; price?: number; color?: string },
  ) {
    return this.servicesService.create(tenantId, data);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar serviço' })
  async update(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() data: { name?: string; description?: string; durationMinutes?: number; price?: number; color?: string; isActive?: boolean },
  ) {
    return this.servicesService.update(tenantId, id, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Excluir serviço' })
  async delete(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.servicesService.delete(tenantId, id);
  }
}
