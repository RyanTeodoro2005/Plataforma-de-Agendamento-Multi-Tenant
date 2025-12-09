import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class TenantsService {
  constructor(private prisma: PrismaService) {}

  async findBySlug(slug: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug },
      include: {
        settings: true,
        services: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException('Empresa não encontrada');
    }

    return tenant;
  }

  async findById(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: { settings: true },
    });

    if (!tenant) {
      throw new NotFoundException('Empresa não encontrada');
    }

    return tenant;
  }

  async update(tenantId: string, data: { name?: string; phone?: string; timezone?: string }) {
    return this.prisma.tenant.update({
      where: { id: tenantId },
      data,
    });
  }

  async updateSettings(
    tenantId: string,
    data: {
      minAdvanceBookingHours?: number;
      maxAdvanceBookingDays?: number;
      slotDurationMinutes?: number;
      bufferBetweenMinutes?: number;
      sendConfirmationEmail?: boolean;
      sendReminderEmail?: boolean;
      reminderHoursBefore?: number;
      primaryColor?: string;
      welcomeMessage?: string;
    },
  ) {
    return this.prisma.tenantSettings.upsert({
      where: { tenantId },
      update: data,
      create: { tenantId, ...data },
    });
  }
}
