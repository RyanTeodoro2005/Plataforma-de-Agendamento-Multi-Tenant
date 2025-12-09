import { Controller, Get, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TenantsService } from './tenants.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

@ApiTags('Tenants')
@Controller('tenants')
export class TenantsController {
  constructor(private tenantsService: TenantsService) {}

  // Rota pública para página de agendamento
  @Get('slug/:slug')
  @ApiOperation({ summary: 'Buscar empresa por slug (público)' })
  async findBySlug(@Param('slug') slug: string) {
    return this.tenantsService.findBySlug(slug);
  }

  @Get('me')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Dados do tenant atual' })
  async getCurrentTenant(@CurrentTenant() tenantId: string) {
    return this.tenantsService.findById(tenantId);
  }

  @Patch('me')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar dados do tenant' })
  async updateTenant(
    @CurrentTenant() tenantId: string,
    @Body() data: { name?: string; phone?: string; timezone?: string },
  ) {
    return this.tenantsService.update(tenantId, data);
  }

  @Patch('me/settings')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar configurações do tenant' })
  async updateSettings(
    @CurrentTenant() tenantId: string,
    @Body() data: Record<string, unknown>,
  ) {
    return this.tenantsService.updateSettings(tenantId, data);
  }
}
