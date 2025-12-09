import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MetricsService } from './metrics.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { startOfMonth, endOfMonth, parseISO } from 'date-fns';

@ApiTags('Metrics')
@Controller('metrics')
@UseGuards(AuthGuard, TenantGuard)
@ApiBearerAuth()
export class MetricsController {
  constructor(private metricsService: MetricsService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Métricas gerais' })
  async getOverview(
    @CurrentTenant() tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const range = this.parseRange(startDate, endDate);
    
    const [metrics, revenue] = await Promise.all([
      this.metricsService.getOverview(tenantId, range),
      this.metricsService.getRevenueEstimate(tenantId, range),
    ]);

    return { metrics, revenue };
  }

  @Get('daily')
  @ApiOperation({ summary: 'Métricas diárias' })
  async getDailyMetrics(
    @CurrentTenant() tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const range = this.parseRange(startDate, endDate);
    return this.metricsService.getDailyMetrics(tenantId, range);
  }

  @Get('services')
  @ApiOperation({ summary: 'Serviços mais populares' })
  async getTopServices(
    @CurrentTenant() tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('limit') limit?: string,
  ) {
    const range = this.parseRange(startDate, endDate);
    return this.metricsService.getTopServices(tenantId, range, Number(limit) || 5);
  }

  private parseRange(startDate?: string, endDate?: string) {
    return {
      startDate: startDate ? parseISO(startDate) : startOfMonth(new Date()),
      endDate: endDate ? parseISO(endDate) : endOfMonth(new Date()),
    };
  }
}
