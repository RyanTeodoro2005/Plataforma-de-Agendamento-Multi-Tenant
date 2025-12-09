import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class CustomersService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async findAll(tenantId: string) {
    return this.prisma.customer.findMany({
      where: { tenantId },
      include: {
        _count: {
          select: { appointments: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(tenantId: string, id: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, tenantId },
      include: {
        appointments: {
          include: { service: true },
          orderBy: { startTime: 'desc' },
        },
      },
    });

    if (!customer) {
      throw new NotFoundException('Cliente não encontrado');
    }

    return customer;
  }

  async loginByEmail(email: string) {
    // Buscar cliente por email (pode ter múltiplos em diferentes tenants)
    const customer = await this.prisma.customer.findFirst({
      where: { email: email.toLowerCase() },
    });

    if (!customer) {
      throw new NotFoundException('Email não encontrado. Crie uma conta ou use o email correto.');
    }

    const token = this.jwtService.sign({
      sub: customer.id,
      id: customer.id,
      email: customer.email,
      type: 'customer',
    });

    return {
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
      },
      token,
    };
  }

  async register(data: { name: string; email: string; phone?: string }) {
    // Verificar se já existe em algum tenant
    const existing = await this.prisma.customer.findFirst({
      where: { email: data.email.toLowerCase() },
    });

    if (existing) {
      // Se já existe, faz login automaticamente
      const token = this.jwtService.sign({
        sub: existing.id,
        id: existing.id,
        email: existing.email,
        name: existing.name,
        phone: existing.phone,
        type: 'customer',
      });

      return {
        customer: {
          id: existing.id,
          name: existing.name,
          email: existing.email,
        },
        token,
      };
    }

    // Cliente novo - não criar no banco ainda, apenas gerar token com os dados
    // O cliente será criado no banco quando fizer o primeiro agendamento
    const tempId = `temp_${Date.now()}`;
    const token = this.jwtService.sign({
      sub: tempId,
      id: tempId,
      email: data.email.toLowerCase(),
      name: data.name,
      phone: data.phone || '',
      type: 'customer',
      isNew: true,
    });

    return {
      customer: {
        id: tempId,
        name: data.name,
        email: data.email.toLowerCase(),
      },
      token,
    };
  }

  async getCustomerAppointmentsByEmail(email: string) {
    // Buscar agendamentos por email em todos os tenants
    return this.prisma.appointment.findMany({
      where: {
        customer: { email: email.toLowerCase() },
      },
      include: {
        service: true,
        tenant: {
          select: { name: true, phone: true, slug: true },
        },
      },
      orderBy: { startTime: 'desc' },
    });
  }

  async getCustomerAppointments(customerId: string) {
    // Se é um ID temporário, retorna lista vazia
    if (customerId.startsWith('temp_')) {
      return [];
    }

    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
    });

    if (!customer) {
      return [];
    }

    return this.getCustomerAppointmentsByEmail(customer.email);
  }

  async cancelAppointment(customerId: string, appointmentId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
    });

    if (!customer) {
      throw new NotFoundException('Cliente não encontrado');
    }

    const appointment = await this.prisma.appointment.findFirst({
      where: {
        id: appointmentId,
        customer: { email: customer.email },
        status: 'CONFIRMED',
      },
    });

    if (!appointment) {
      throw new NotFoundException('Agendamento não encontrado ou já cancelado');
    }

    return this.prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelReason: 'Cancelado pelo cliente',
      },
    });
  }
}
