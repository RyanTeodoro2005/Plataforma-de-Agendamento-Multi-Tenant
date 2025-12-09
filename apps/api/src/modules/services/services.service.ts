import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ServicesService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string) {
    return this.prisma.service.findMany({
      where: { tenantId },
      orderBy: { name: 'asc' },
    });
  }

  async findActive(tenantId: string) {
    return this.prisma.service.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async findById(tenantId: string, serviceId: string) {
    const service = await this.prisma.service.findFirst({
      where: { id: serviceId, tenantId },
    });

    if (!service) {
      throw new NotFoundException('Serviço não encontrado');
    }

    return service;
  }

  async create(
    tenantId: string,
    data: {
      name: string;
      description?: string;
      durationMinutes: number;
      price?: number;
      color?: string;
    },
  ) {
    return this.prisma.service.create({
      data: {
        tenantId,
        ...data,
      },
    });
  }

  async update(
    tenantId: string,
    serviceId: string,
    data: {
      name?: string;
      description?: string;
      durationMinutes?: number;
      price?: number;
      color?: string;
      isActive?: boolean;
    },
  ) {
    await this.findById(tenantId, serviceId);

    return this.prisma.service.update({
      where: { id: serviceId },
      data,
    });
  }

  async delete(tenantId: string, serviceId: string) {
    await this.findById(tenantId, serviceId);

    await this.prisma.service.delete({ where: { id: serviceId } });

    return { success: true };
  }
}
