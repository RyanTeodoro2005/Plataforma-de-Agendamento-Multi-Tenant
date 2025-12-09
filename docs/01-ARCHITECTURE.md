# Arquitetura do Sistema de Agendamento Multi-Tenant

## Visão Geral

Sistema SaaS de agendamento de serviços para empresas de pequeno e médio porte (clínicas, barbearias, consultores) com isolamento total de dados entre tenants.

## Tech Stack

| Camada | Tecnologia |
|--------|------------|
| Frontend | Next.js 14 (App Router) + React 18 + TypeScript |
| UI | Tailwind CSS + shadcn/ui + Lucide Icons |
| Backend | NestJS + TypeScript |
| Banco de Dados | PostgreSQL 15+ com Row-Level Security |
| ORM | Prisma |
| Autenticação | NextAuth.js + JWT |
| Email | Resend |
| Integração | Google Calendar API |
| Filas | BullMQ + Redis |
| Deploy | Vercel (frontend) + Railway/Render (backend) |

---

## Estrutura de Pastas

```
plataforma-agendamento/
├── apps/
│   ├── web/                          # Frontend Next.js
│   │   ├── app/
│   │   │   ├── (auth)/               # Rotas públicas (login, register)
│   │   │   ├── (dashboard)/          # Rotas protegidas do tenant
│   │   │   │   ├── agenda/
│   │   │   │   ├── clientes/
│   │   │   │   ├── servicos/
│   │   │   │   ├── configuracoes/
│   │   │   │   └── metricas/
│   │   │   ├── (booking)/            # Página pública de agendamento
│   │   │   │   └── [slug]/           # URL personalizada do tenant
│   │   │   └── api/
│   │   │       ├── auth/
│   │   │       └── webhooks/
│   │   ├── components/
│   │   │   ├── ui/                   # shadcn/ui components
│   │   │   ├── forms/
│   │   │   ├── calendar/
│   │   │   └── dashboard/
│   │   ├── lib/
│   │   │   ├── api-client.ts
│   │   │   ├── auth.ts
│   │   │   └── utils.ts
│   │   └── hooks/
│   │
│   └── api/                          # Backend NestJS
│       ├── src/
│       │   ├── common/
│       │   │   ├── decorators/
│       │   │   │   ├── current-tenant.decorator.ts
│       │   │   │   └── current-user.decorator.ts
│       │   │   ├── guards/
│       │   │   │   ├── auth.guard.ts
│       │   │   │   └── tenant.guard.ts
│       │   │   ├── interceptors/
│       │   │   │   └── tenant-context.interceptor.ts
│       │   │   ├── filters/
│       │   │   │   └── http-exception.filter.ts
│       │   │   └── pipes/
│       │   │       └── validation.pipe.ts
│       │   │
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   │   ├── auth.controller.ts
│       │   │   │   ├── auth.service.ts
│       │   │   │   ├── auth.module.ts
│       │   │   │   ├── strategies/
│       │   │   │   │   ├── jwt.strategy.ts
│       │   │   │   │   └── google.strategy.ts
│       │   │   │   └── dto/
│       │   │   │
│       │   │   ├── tenants/
│       │   │   │   ├── tenants.controller.ts
│       │   │   │   ├── tenants.service.ts
│       │   │   │   ├── tenants.repository.ts
│       │   │   │   └── entities/
│       │   │   │       └── tenant.entity.ts
│       │   │   │
│       │   │   ├── users/
│       │   │   │   ├── users.controller.ts
│       │   │   │   ├── users.service.ts
│       │   │   │   └── entities/
│       │   │   │
│       │   │   ├── services/          # Serviços oferecidos pelo tenant
│       │   │   │   ├── services.controller.ts
│       │   │   │   ├── services.service.ts
│       │   │   │   └── entities/
│       │   │   │
│       │   │   ├── appointments/
│       │   │   │   ├── appointments.controller.ts
│       │   │   │   ├── appointments.service.ts
│       │   │   │   ├── appointments.repository.ts
│       │   │   │   ├── dto/
│       │   │   │   │   ├── create-appointment.dto.ts
│       │   │   │   │   └── update-appointment.dto.ts
│       │   │   │   └── entities/
│       │   │   │       └── appointment.entity.ts
│       │   │   │
│       │   │   ├── availability/
│       │   │   │   ├── availability.controller.ts
│       │   │   │   ├── availability.service.ts
│       │   │   │   └── entities/
│       │   │   │       ├── business-hours.entity.ts
│       │   │   │       └── blocked-time.entity.ts
│       │   │   │
│       │   │   ├── notifications/
│       │   │   │   ├── notifications.module.ts
│       │   │   │   ├── notifications.service.ts
│       │   │   │   ├── email.service.ts
│       │   │   │   ├── templates/
│       │   │   │   │   ├── confirmation.template.ts
│       │   │   │   │   ├── reminder.template.ts
│       │   │   │   │   └── cancellation.template.ts
│       │   │   │   └── jobs/
│       │   │   │       └── reminder.processor.ts
│       │   │   │
│       │   │   ├── google-calendar/
│       │   │   │   ├── google-calendar.module.ts
│       │   │   │   ├── google-calendar.service.ts
│       │   │   │   ├── google-calendar.controller.ts
│       │   │   │   └── sync.processor.ts
│       │   │   │
│       │   │   └── metrics/
│       │   │       ├── metrics.controller.ts
│       │   │       ├── metrics.service.ts
│       │   │       └── dto/
│       │   │
│       │   ├── database/
│       │   │   ├── prisma.service.ts
│       │   │   └── prisma.module.ts
│       │   │
│       │   └── config/
│       │       ├── app.config.ts
│       │       ├── database.config.ts
│       │       └── google.config.ts
│       │
│       └── prisma/
│           ├── schema.prisma
│           └── migrations/
│
├── packages/
│   └── shared/                       # Tipos e utilitários compartilhados
│       ├── types/
│       ├── constants/
│       └── utils/
│           └── timezone.ts
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Padrões de Projeto

### 1. Repository Pattern
Isola a lógica de acesso a dados, facilitando testes e manutenção.

```typescript
// appointments.repository.ts
@Injectable()
export class AppointmentsRepository {
  constructor(private prisma: PrismaService) {}

  async findByTenantAndDateRange(
    tenantId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<Appointment[]> {
    return this.prisma.appointment.findMany({
      where: {
        tenantId,
        startTime: { gte: startDate },
        endTime: { lte: endDate },
      },
      include: { customer: true, service: true },
    });
  }
}
```

### 2. Service Layer
Contém toda a lógica de negócio, validações e orquestração.

```typescript
// appointments.service.ts
@Injectable()
export class AppointmentsService {
  constructor(
    private repository: AppointmentsRepository,
    private availabilityService: AvailabilityService,
    private notificationsService: NotificationsService,
    private googleCalendarService: GoogleCalendarService,
  ) {}

  async create(tenantId: string, dto: CreateAppointmentDto): Promise<Appointment> {
    // 1. Validar disponibilidade
    // 2. Verificar conflitos
    // 3. Criar agendamento
    // 4. Enviar notificação
    // 5. Sincronizar com Google Calendar
  }
}
```

### 3. Controller Layer
Apenas recebe requisições, valida DTOs e delega para services.

```typescript
// appointments.controller.ts
@Controller('appointments')
@UseGuards(AuthGuard, TenantGuard)
export class AppointmentsController {
  constructor(private service: AppointmentsService) {}

  @Post()
  async create(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateAppointmentDto,
  ) {
    return this.service.create(tenantId, dto);
  }
}
```

---

## Fluxo de Requisição

```
Request → AuthGuard → TenantGuard → Controller → Service → Repository → Database
                ↓
         TenantContext (AsyncLocalStorage)
                ↓
         Todas as queries filtradas por tenantId
```
