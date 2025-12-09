import { Controller, Get, Post, Patch, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CustomersService } from './customers.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { CustomerAuthGuard } from '../../common/guards/customer-auth.guard';

@ApiTags('Customers')
@Controller('customers')
export class CustomersController {
  constructor(private customersService: CustomersService) {}

  // Rotas para o dono do negócio
  @Get()
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar clientes do tenant' })
  async findAll(@CurrentTenant() tenantId: string) {
    return this.customersService.findAll(tenantId);
  }

  @Get(':id')
  @UseGuards(AuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buscar cliente por ID' })
  async findOne(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.customersService.findOne(tenantId, id);
  }

  // Rotas de autenticação do cliente
  @Post('auth/login')
  @ApiOperation({ summary: 'Login do cliente por email' })
  async login(@Body() data: { email: string }) {
    return this.customersService.loginByEmail(data.email);
  }

  @Post('auth/register')
  @ApiOperation({ summary: 'Cadastro do cliente' })
  async register(@Body() data: { name: string; email: string; phone?: string }) {
    return this.customersService.register(data);
  }

  // Rotas para o cliente logado
  @Get('me/appointments')
  @UseGuards(CustomerAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar agendamentos do cliente' })
  async getMyAppointments(@Req() req: any) {
    // Se cliente é novo (ID temporário), busca por email
    if (req.customer.id?.startsWith('temp_') && req.customer.email) {
      return this.customersService.getCustomerAppointmentsByEmail(req.customer.email);
    }
    return this.customersService.getCustomerAppointments(req.customer.id);
  }

  @Patch('me/appointments/:id/cancel')
  @UseGuards(CustomerAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancelar agendamento do cliente' })
  async cancelMyAppointment(@Req() req: any, @Param('id') id: string) {
    return this.customersService.cancelAppointment(req.customer.id, id);
  }
}
