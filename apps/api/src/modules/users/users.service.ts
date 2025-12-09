import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string) {
    return this.prisma.user.findMany({
      where: { tenantId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatarUrl: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async findById(tenantId: string, userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, tenantId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatarUrl: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return user;
  }

  async create(
    tenantId: string,
    data: { email: string; name: string; password: string; role?: 'ADMIN' | 'STAFF' },
  ) {
    const existing = await this.prisma.user.findFirst({
      where: { tenantId, email: data.email },
    });

    if (existing) {
      throw new ConflictException('Email já cadastrado');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    return this.prisma.user.create({
      data: {
        tenantId,
        email: data.email,
        name: data.name,
        passwordHash,
        role: data.role || 'STAFF',
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
      },
    });
  }

  async update(
    tenantId: string,
    userId: string,
    data: { name?: string; role?: 'ADMIN' | 'STAFF'; isActive?: boolean },
  ) {
    await this.findById(tenantId, userId);

    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
      },
    });
  }

  async delete(tenantId: string, userId: string) {
    const user = await this.findById(tenantId, userId);

    if (user.role === 'OWNER') {
      throw new ConflictException('Não é possível excluir o proprietário');
    }

    await this.prisma.user.delete({ where: { id: userId } });

    return { success: true };
  }
}
