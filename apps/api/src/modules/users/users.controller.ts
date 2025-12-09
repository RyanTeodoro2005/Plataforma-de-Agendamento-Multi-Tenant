import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

@ApiTags('Users')
@Controller('users')
@UseGuards(AuthGuard, TenantGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Listar usuários do tenant' })
  async findAll(@CurrentTenant() tenantId: string) {
    return this.usersService.findAll(tenantId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar usuário por ID' })
  async findById(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.usersService.findById(tenantId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Criar novo usuário' })
  async create(
    @CurrentTenant() tenantId: string,
    @Body() data: { email: string; name: string; password: string; role?: 'ADMIN' | 'STAFF' },
  ) {
    return this.usersService.create(tenantId, data);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar usuário' })
  async update(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() data: { name?: string; role?: 'ADMIN' | 'STAFF'; isActive?: boolean },
  ) {
    return this.usersService.update(tenantId, id, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Excluir usuário' })
  async delete(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.usersService.delete(tenantId, id);
  }
}
