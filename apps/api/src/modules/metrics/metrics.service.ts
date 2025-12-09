import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { startOfMonth, endOfMonth, subDays } from 'date-fns';

interface DateRange {
  startDate: Date;
  endDate: Date;
}

@Injectable()
export class MetricsService {
  constructor(private prisma: PrismaService) {}

  async getOverview(tenantId: string, range: DateRange) {
    const statusCounts = await this.prisma.appointment.groupBy({
      by: ['status'],
      where: {
        tenantId,
        startTime: { gte: range.startDate },
        endTime: { lte: range.endDate },
      },
      _count: { id: true },
    });

    const metrics = {
      total: 0,
      completed: 0,
      cancelled: 0,
      noShow: 0,
      pending: 0,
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

    const completionRate = metrics.total > 0 ? Math.round((metrics.completed / metrics.total) * 100) : 0;
    const cancellationRate = metrics.total > 0 ? Math.round((metrics.cancelled / metrics.total) * 100) : 0;

    return { ...metrics, completionRate, cancellationRate };
  }

  async getDailyMetrics(tenantId: string, range: DateRange) {
    const appointments = await this.prisma.appointment.findMany({
      where: {
        tenantId,
        startTime: { gte: range.startDate, lte: range.endDate },
      },
      select: { startTime: true, status: true },
    });

    const dailyMap = new Map<string, { date: string; completed: number; cancelled: number; noShow: number }>();

    appointments.forEach((apt) => {
      const dateStr = apt.startTime.toISOString().split('T')[0];
      
      if (!dailyMap.has(dateStr)) {
        dailyMap.set(dateStr, { date: dateStr, completed: 0, cancelled: 0, noShow: 0 });
      }

      const metric = dailyMap.get(dateStr)!;
      
      if (apt.status === 'COMPLETED') metric.completed++;
      else if (apt.status === 'CANCELLED') metric.cancelled++;
      else if (apt.status === 'NO_SHOW') metric.noShow++;
    });

    return Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  }

  async getTopServices(tenantId: string, range: DateRange, limit = 5) {
    const services = await this.prisma.appointment.groupBy({
      by: ['serviceId'],
      where: {
        tenantId,
        startTime: { gte: range.startDate, lte: range.endDate },
        status: 'COMPLETED',
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: limit,
    });

    const serviceIds = services.map((s) => s.serviceId);
    const serviceDetails = await this.prisma.service.findMany({
      where: { id: { in: serviceIds } },
      select: { id: true, name: true, price: true },
    });

    return services.map((s) => {
      const detail = serviceDetails.find((d) => d.id === s.serviceId);
      return {
        serviceId: s.serviceId,
        serviceName: detail?.name || 'Desconhecido',
        count: s._count.id,
        revenue: detail?.price ? Number(detail.price) * s._count.id : 0,
      };
    });
  }

  async getRevenueEstimate(tenantId: string, range: DateRange) {
    const completed = await this.prisma.appointment.findMany({
      where: {
        tenantId,
        startTime: { gte: range.startDate, lte: range.endDate },
        status: 'COMPLETED',
      },
      include: { service: { select: { price: true } } },
    });

    const total = completed.reduce((sum, apt) => {
      return sum + (apt.service.price ? Number(apt.service.price) : 0);
    }, 0);

    return {
      total,
      count: completed.length,
      average: completed.length > 0 ? Math.round(total / completed.length) : 0,
    };
  }
}
