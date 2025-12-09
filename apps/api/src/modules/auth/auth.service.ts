import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../database/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    // Verificar se slug já existe
    const existingTenant = await this.prisma.tenant.findUnique({
      where: { slug: dto.slug },
    });

    if (existingTenant) {
      throw new ConflictException('Este slug já está em uso');
    }

    // Verificar se email já existe
    const existingEmail = await this.prisma.tenant.findUnique({
      where: { email: dto.email },
    });

    if (existingEmail) {
      throw new ConflictException('Este email já está cadastrado');
    }

    // Hash da senha
    const passwordHash = await bcrypt.hash(dto.password, 10);

    // Criar tenant e usuário owner
    const tenant = await this.prisma.tenant.create({
      data: {
        name: dto.businessName,
        slug: dto.slug,
        email: dto.email,
        phone: dto.phone,
        timezone: dto.timezone || 'America/Sao_Paulo',
        settings: {
          create: {},
        },
        users: {
          create: {
            email: dto.email,
            name: dto.ownerName,
            passwordHash,
            role: 'OWNER',
          },
        },
        businessHours: {
          createMany: {
            data: [
              { dayOfWeek: 1, startTime: '09:00', endTime: '18:00', isEnabled: true },
              { dayOfWeek: 2, startTime: '09:00', endTime: '18:00', isEnabled: true },
              { dayOfWeek: 3, startTime: '09:00', endTime: '18:00', isEnabled: true },
              { dayOfWeek: 4, startTime: '09:00', endTime: '18:00', isEnabled: true },
              { dayOfWeek: 5, startTime: '09:00', endTime: '18:00', isEnabled: true },
              { dayOfWeek: 6, startTime: '09:00', endTime: '13:00', isEnabled: true },
              { dayOfWeek: 0, startTime: '09:00', endTime: '13:00', isEnabled: false },
            ],
          },
        },
      },
      include: {
        users: true,
      },
    });

    const user = tenant.users[0];
    const token = await this.generateToken(user.id, user.email, tenant.id, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      tenant: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
      },
      token,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findFirst({
      where: { email: dto.email },
      include: { tenant: true },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Usuário desativado');
    }

    const token = await this.generateToken(user.id, user.email, user.tenantId, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      tenant: {
        id: user.tenant.id,
        name: user.tenant.name,
        slug: user.tenant.slug,
      },
      token,
    };
  }

  async validateToken(token: string) {
    try {
      const payload = await this.jwtService.verifyAsync(token);
      return payload;
    } catch {
      throw new UnauthorizedException('Token inválido');
    }
  }

  private async generateToken(
    userId: string,
    email: string,
    tenantId: string,
    role: string,
  ): Promise<string> {
    return this.jwtService.signAsync({
      sub: userId,
      id: userId,
      email,
      tenantId,
      role,
    });
  }
}
