# Dashboard e Métricas

## Visão Geral

O dashboard fornece insights sobre o desempenho do negócio:
- **Atendimentos realizados vs. cancelados**
- **Taxa de no-show**
- **Serviços mais populares**
- **Horários de pico**
- **Receita estimada**

---

## Serviço de Métricas

```typescript
// src/modules/metrics/metrics.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { startOfDay, endOfDay, startOfMonth, endOfMonth, subDays, subMonths } from 'date-fns';

interface DateRange {
  startDate: Date;
  endDate: Date;
}

interface AppointmentMetrics {
  total: number;
  completed: number;
  cancelled: number;
  noShow: number;
  pending: number;
  completionRate: number;
  cancellationRate: number;
}

interface DailyMetric {
  date: string;
  completed: number;
  cancelled: number;
  noShow: number;
}

interface ServiceMetric {
  serviceId: string;
  serviceName: string;
  count: number;
  revenue: number;
}

interface HourlyDistribution {
  hour: number;
  count: number;
}

@Injectable()
export class MetricsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Métricas gerais de agendamentos
   */
  async getAppointmentMetrics(
    tenantId: string,
    range: DateRange,
  ): Promise<AppointmentMetrics> {
    const statusCounts = await this.prisma.appointment.groupBy({
      by: ['status'],
      where: {
        tenantId,
        startTime: { gte: range.startDate },
        endTime: { lte: range.endDate },
      },
      _count: { id: true },
    });

    const metrics: AppointmentMetrics = {
      total: 0,
      completed: 0,
      cancelled: 0,
      noShow: 0,
      pending: 0,
      completionRate: 0,
      cancellationRate: 0,
    };

    statusCounts.forEach((item) => {
      const count = item._count.id;
      metrics.total += count;

      switch (item.status) {
        case 'COMPLETED':
          metrics.completed = count;
          break;
        case 'CANCELLED':
          metrics.cancelled = count;
          break;
        case 'NO_SHOW':
          metrics.noShow = count;
          break;
        case 'PENDING':
        case 'CONFIRMED':
          metrics.pending += count;
          break;
      }
    });

    if (metrics.total > 0) {
      metrics.completionRate = Math.round((metrics.completed / metrics.total) * 100);
      metrics.cancellationRate = Math.round((metrics.cancelled / metrics.total) * 100);
    }

    return metrics;
  }

  /**
   * Métricas diárias para gráfico de linha
   */
  async getDailyMetrics(
    tenantId: string,
    range: DateRange,
  ): Promise<DailyMetric[]> {
    const appointments = await this.prisma.$queryRaw<
      { date: string; status: string; count: bigint }[]
    >`
      SELECT 
        DATE("startTime" AT TIME ZONE 'UTC') as date,
        status,
        COUNT(*) as count
      FROM "Appointment"
      WHERE "tenantId" = ${tenantId}
        AND "startTime" >= ${range.startDate}
        AND "startTime" <= ${range.endDate}
      GROUP BY DATE("startTime" AT TIME ZONE 'UTC'), status
      ORDER BY date
    `;

    // Agrupar por data
    const dailyMap = new Map<string, DailyMetric>();

    appointments.forEach((row) => {
      const dateStr = row.date;
      if (!dailyMap.has(dateStr)) {
        dailyMap.set(dateStr, {
          date: dateStr,
          completed: 0,
          cancelled: 0,
          noShow: 0,
        });
      }

      const metric = dailyMap.get(dateStr)!;
      const count = Number(row.count);

      switch (row.status) {
        case 'COMPLETED':
          metric.completed = count;
          break;
        case 'CANCELLED':
          metric.cancelled = count;
          break;
        case 'NO_SHOW':
          metric.noShow = count;
          break;
      }
    });

    return Array.from(dailyMap.values());
  }

  /**
   * Serviços mais populares
   */
  async getTopServices(
    tenantId: string,
    range: DateRange,
    limit: number = 5,
  ): Promise<ServiceMetric[]> {
    const services = await this.prisma.$queryRaw<
      { serviceId: string; serviceName: string; count: bigint; revenue: number }[]
    >`
      SELECT 
        s.id as "serviceId",
        s.name as "serviceName",
        COUNT(a.id) as count,
        COALESCE(SUM(s.price), 0) as revenue
      FROM "Appointment" a
      JOIN "Service" s ON a."serviceId" = s.id
      WHERE a."tenantId" = ${tenantId}
        AND a."startTime" >= ${range.startDate}
        AND a."startTime" <= ${range.endDate}
        AND a.status = 'COMPLETED'
      GROUP BY s.id, s.name
      ORDER BY count DESC
      LIMIT ${limit}
    `;

    return services.map((s) => ({
      serviceId: s.serviceId,
      serviceName: s.serviceName,
      count: Number(s.count),
      revenue: Number(s.revenue),
    }));
  }

  /**
   * Distribuição por horário
   */
  async getHourlyDistribution(
    tenantId: string,
    range: DateRange,
  ): Promise<HourlyDistribution[]> {
    const distribution = await this.prisma.$queryRaw<
      { hour: number; count: bigint }[]
    >`
      SELECT 
        EXTRACT(HOUR FROM "startTime") as hour,
        COUNT(*) as count
      FROM "Appointment"
      WHERE "tenantId" = ${tenantId}
        AND "startTime" >= ${range.startDate}
        AND "startTime" <= ${range.endDate}
        AND status IN ('COMPLETED', 'CONFIRMED')
      GROUP BY EXTRACT(HOUR FROM "startTime")
      ORDER BY hour
    `;

    return distribution.map((d) => ({
      hour: Number(d.hour),
      count: Number(d.count),
    }));
  }

  /**
   * Comparação com período anterior
   */
  async getComparison(
    tenantId: string,
    currentRange: DateRange,
  ): Promise<{
    current: AppointmentMetrics;
    previous: AppointmentMetrics;
    growth: number;
  }> {
    const daysDiff = Math.ceil(
      (currentRange.endDate.getTime() - currentRange.startDate.getTime()) /
        (1000 * 60 * 60 * 24),
    );

    const previousRange: DateRange = {
      startDate: subDays(currentRange.startDate, daysDiff),
      endDate: subDays(currentRange.endDate, daysDiff),
    };

    const [current, previous] = await Promise.all([
      this.getAppointmentMetrics(tenantId, currentRange),
      this.getAppointmentMetrics(tenantId, previousRange),
    ]);

    const growth =
      previous.completed > 0
        ? Math.round(((current.completed - previous.completed) / previous.completed) * 100)
        : current.completed > 0
        ? 100
        : 0;

    return { current, previous, growth };
  }

  /**
   * Receita estimada
   */
  async getRevenueMetrics(
    tenantId: string,
    range: DateRange,
  ): Promise<{ total: number; average: number; byService: ServiceMetric[] }> {
    const result = await this.prisma.$queryRaw<
      { total: number; count: bigint }[]
    >`
      SELECT 
        COALESCE(SUM(s.price), 0) as total,
        COUNT(a.id) as count
      FROM "Appointment" a
      JOIN "Service" s ON a."serviceId" = s.id
      WHERE a."tenantId" = ${tenantId}
        AND a."startTime" >= ${range.startDate}
        AND a."startTime" <= ${range.endDate}
        AND a.status = 'COMPLETED'
    `;

    const total = Number(result[0]?.total || 0);
    const count = Number(result[0]?.count || 0);
    const byService = await this.getTopServices(tenantId, range, 10);

    return {
      total,
      average: count > 0 ? Math.round(total / count) : 0,
      byService,
    };
  }
}
```

---

## Controller de Métricas

```typescript
// src/modules/metrics/metrics.controller.ts
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { MetricsService } from './metrics.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { startOfMonth, endOfMonth, subDays, parseISO } from 'date-fns';

@ApiTags('Metrics')
@Controller('metrics')
@UseGuards(AuthGuard, TenantGuard)
export class MetricsController {
  constructor(private metricsService: MetricsService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Métricas gerais do período' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getOverview(
    @CurrentTenant() tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const range = this.parseRange(startDate, endDate);
    
    const [metrics, comparison, revenue] = await Promise.all([
      this.metricsService.getAppointmentMetrics(tenantId, range),
      this.metricsService.getComparison(tenantId, range),
      this.metricsService.getRevenueMetrics(tenantId, range),
    ]);

    return {
      metrics,
      comparison,
      revenue,
    };
  }

  @Get('daily')
  @ApiOperation({ summary: 'Métricas diárias para gráficos' })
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

  @Get('hourly')
  @ApiOperation({ summary: 'Distribuição por horário' })
  async getHourlyDistribution(
    @CurrentTenant() tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const range = this.parseRange(startDate, endDate);
    return this.metricsService.getHourlyDistribution(tenantId, range);
  }

  private parseRange(startDate?: string, endDate?: string) {
    return {
      startDate: startDate ? parseISO(startDate) : startOfMonth(new Date()),
      endDate: endDate ? parseISO(endDate) : endOfMonth(new Date()),
    };
  }
}
```

---

## Componentes Frontend (React)

```tsx
// apps/web/components/dashboard/metrics-cards.tsx
'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowUpIcon, ArrowDownIcon, CalendarCheck, CalendarX, Users, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MetricsCardsProps {
  metrics: {
    completed: number;
    cancelled: number;
    total: number;
    completionRate: number;
    cancellationRate: number;
  };
  revenue: {
    total: number;
    average: number;
  };
  growth: number;
}

export function MetricsCards({ metrics, revenue, growth }: MetricsCardsProps) {
  const cards = [
    {
      title: 'Atendimentos Realizados',
      value: metrics.completed,
      icon: CalendarCheck,
      description: `${metrics.completionRate}% do total`,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      title: 'Cancelamentos',
      value: metrics.cancelled,
      icon: CalendarX,
      description: `${metrics.cancellationRate}% do total`,
      color: 'text-red-600',
      bgColor: 'bg-red-100',
    },
    {
      title: 'Total de Agendamentos',
      value: metrics.total,
      icon: Users,
      description: growth !== 0 ? (
        <span className={cn('flex items-center gap-1', growth > 0 ? 'text-green-600' : 'text-red-600')}>
          {growth > 0 ? <ArrowUpIcon className="h-4 w-4" /> : <ArrowDownIcon className="h-4 w-4" />}
          {Math.abs(growth)}% vs período anterior
        </span>
      ) : 'Sem variação',
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'Receita Estimada',
      value: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(revenue.total),
      icon: DollarSign,
      description: `Média: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(revenue.average)}`,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100',
      isMonetary: true,
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {card.title}
            </CardTitle>
            <div className={cn('p-2 rounded-full', card.bgColor)}>
              <card.icon className={cn('h-4 w-4', card.color)} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {card.isMonetary ? card.value : card.value.toLocaleString('pt-BR')}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {card.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
```

```tsx
// apps/web/components/dashboard/appointments-chart.tsx
'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface DailyMetric {
  date: string;
  completed: number;
  cancelled: number;
  noShow: number;
}

interface AppointmentsChartProps {
  data: DailyMetric[];
}

export function AppointmentsChart({ data }: AppointmentsChartProps) {
  const formattedData = data.map((item) => ({
    ...item,
    dateFormatted: format(parseISO(item.date), 'dd/MM', { locale: ptBR }),
  }));

  return (
    <Card className="col-span-4">
      <CardHeader>
        <CardTitle>Atendimentos por Dia</CardTitle>
      </CardHeader>
      <CardContent className="pl-2">
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={formattedData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="dateFormatted"
              stroke="#888888"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#888888"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
              }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="completed"
              name="Realizados"
              stroke="#22c55e"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="cancelled"
              name="Cancelados"
              stroke="#ef4444"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="noShow"
              name="No-show"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
```

```tsx
// apps/web/components/dashboard/top-services.tsx
'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

interface ServiceMetric {
  serviceId: string;
  serviceName: string;
  count: number;
  revenue: number;
}

interface TopServicesProps {
  services: ServiceMetric[];
}

export function TopServices({ services }: TopServicesProps) {
  const maxCount = Math.max(...services.map((s) => s.count), 1);

  return (
    <Card className="col-span-3">
      <CardHeader>
        <CardTitle>Serviços Mais Populares</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {services.map((service) => (
            <div key={service.serviceId} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{service.serviceName}</span>
                <span className="text-sm text-muted-foreground">
                  {service.count} agendamentos
                </span>
              </div>
              <Progress value={(service.count / maxCount) * 100} />
              <p className="text-xs text-muted-foreground">
                Receita: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(service.revenue)}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
```
