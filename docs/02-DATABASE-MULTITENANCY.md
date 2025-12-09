# Banco de Dados e Multi-Tenancy

## Estratégia de Isolamento

Utilizamos **Row-Level Security (RLS)** do PostgreSQL combinado com **tenant_id em todas as tabelas**. Isso garante isolamento total mesmo em caso de bugs na aplicação.

---

## Schema do Banco de Dados (Prisma)

```prisma
// prisma/schema.prisma

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["multiSchema", "postgresqlExtensions"]
}

datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")
  extensions = [uuid_ossp(map: "uuid-ossp")]
}

// ============================================
// TENANT (Empresa)
// ============================================
model Tenant {
  id        String   @id @default(uuid())
  name      String
  slug      String   @unique  // URL personalizada: app.com/agendar/slug
  email     String   @unique
  phone     String?
  timezone  String   @default("America/Sao_Paulo")
  logoUrl   String?
  
  // Configurações
  settings  TenantSettings?
  
  // Relacionamentos
  users         User[]
  customers     Customer[]
  services      Service[]
  appointments  Appointment[]
  businessHours BusinessHours[]
  blockedTimes  BlockedTime[]
  
  // Google Calendar
  googleCalendarIntegration GoogleCalendarIntegration?
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([slug])
}

model TenantSettings {
  id                    String  @id @default(uuid())
  tenantId              String  @unique
  tenant                Tenant  @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  
  // Configurações de agendamento
  minAdvanceBookingHours   Int     @default(1)    // Mínimo de horas de antecedência
  maxAdvanceBookingDays    Int     @default(30)   // Máximo de dias no futuro
  slotDurationMinutes      Int     @default(30)   // Duração padrão do slot
  bufferBetweenMinutes     Int     @default(0)    // Intervalo entre agendamentos
  
  // Notificações
  sendConfirmationEmail    Boolean @default(true)
  sendReminderEmail        Boolean @default(true)
  reminderHoursBefore      Int     @default(24)
  
  // Personalização
  primaryColor             String  @default("#3B82F6")
  welcomeMessage           String?
}

// ============================================
// USUÁRIOS (Funcionários do Tenant)
// ============================================
model User {
  id           String   @id @default(uuid())
  tenantId     String
  tenant       Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  
  email        String
  passwordHash String?
  name         String
  role         UserRole @default(STAFF)
  avatarUrl    String?
  isActive     Boolean  @default(true)
  
  // Google OAuth
  googleId     String?
  
  appointments Appointment[]
  
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@unique([tenantId, email])
  @@index([tenantId])
}

enum UserRole {
  OWNER    // Dono do tenant, acesso total
  ADMIN    // Administrador
  STAFF    // Funcionário que atende
}

// ============================================
// CLIENTES (Quem agenda)
// ============================================
model Customer {
  id           String   @id @default(uuid())
  tenantId     String
  tenant       Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  
  name         String
  email        String
  phone        String?
  notes        String?
  
  appointments Appointment[]
  
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@unique([tenantId, email])
  @@index([tenantId])
}

// ============================================
// SERVIÇOS
// ============================================
model Service {
  id              String   @id @default(uuid())
  tenantId        String
  tenant          Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  
  name            String
  description     String?
  durationMinutes Int
  price           Decimal? @db.Decimal(10, 2)
  isActive        Boolean  @default(true)
  color           String   @default("#3B82F6")
  
  appointments    Appointment[]
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([tenantId])
}

// ============================================
// AGENDAMENTOS
// ============================================
model Appointment {
  id              String            @id @default(uuid())
  tenantId        String
  tenant          Tenant            @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  
  customerId      String
  customer        Customer          @relation(fields: [customerId], references: [id])
  
  serviceId       String
  service         Service           @relation(fields: [serviceId], references: [id])
  
  userId          String?           // Funcionário responsável (opcional)
  user            User?             @relation(fields: [userId], references: [id])
  
  // Horários armazenados em UTC
  startTime       DateTime
  endTime         DateTime
  
  status          AppointmentStatus @default(CONFIRMED)
  notes           String?
  
  // Google Calendar sync
  googleEventId   String?
  lastSyncedAt    DateTime?
  
  // Metadados
  cancelledAt     DateTime?
  cancelReason    String?
  
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  @@index([tenantId])
  @@index([tenantId, startTime])
  @@index([tenantId, status])
  @@index([googleEventId])
}

enum AppointmentStatus {
  PENDING     // Aguardando confirmação
  CONFIRMED   // Confirmado
  COMPLETED   // Realizado
  CANCELLED   // Cancelado
  NO_SHOW     // Cliente não compareceu
}

// ============================================
// DISPONIBILIDADE
// ============================================
model BusinessHours {
  id        String   @id @default(uuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  
  dayOfWeek Int      // 0 = Domingo, 6 = Sábado
  startTime String   // "09:00" (horário local do tenant)
  endTime   String   // "18:00"
  isEnabled Boolean  @default(true)

  @@unique([tenantId, dayOfWeek])
  @@index([tenantId])
}

model BlockedTime {
  id        String   @id @default(uuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  
  startTime DateTime // UTC
  endTime   DateTime // UTC
  reason    String?
  isAllDay  Boolean  @default(false)

  @@index([tenantId])
  @@index([tenantId, startTime, endTime])
}

// ============================================
// GOOGLE CALENDAR INTEGRATION
// ============================================
model GoogleCalendarIntegration {
  id              String   @id @default(uuid())
  tenantId        String   @unique
  tenant          Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  
  googleEmail     String
  accessToken     String   @db.Text
  refreshToken    String   @db.Text
  tokenExpiresAt  DateTime
  calendarId      String   @default("primary")
  
  // Sync settings
  syncEnabled     Boolean  @default(true)
  lastSyncAt      DateTime?
  syncToken       String?  // Para incremental sync
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}
```

---

## Row-Level Security (RLS)

Execute após as migrations do Prisma:

```sql
-- migrations/rls_policies.sql

-- Habilitar RLS em todas as tabelas com tenant_id
ALTER TABLE "Customer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Service" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Appointment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BusinessHours" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BlockedTime" ENABLE ROW LEVEL SECURITY;

-- Criar função para obter tenant_id da sessão
CREATE OR REPLACE FUNCTION current_tenant_id() 
RETURNS TEXT AS $$
  SELECT current_setting('app.current_tenant_id', TRUE);
$$ LANGUAGE SQL SECURITY DEFINER;

-- Políticas para Customer
CREATE POLICY tenant_isolation_customer ON "Customer"
  USING ("tenantId" = current_tenant_id());

-- Políticas para Appointment
CREATE POLICY tenant_isolation_appointment ON "Appointment"
  USING ("tenantId" = current_tenant_id());

-- Políticas para Service
CREATE POLICY tenant_isolation_service ON "Service"
  USING ("tenantId" = current_tenant_id());

-- Repetir para outras tabelas...
```

---

## Middleware de Tenant Context

```typescript
// src/common/interceptors/tenant-context.interceptor.ts
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';

export const tenantContext = new AsyncLocalStorage<{ tenantId: string }>();

@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest();
    const tenantId = request.user?.tenantId;

    if (!tenantId) {
      return next.handle();
    }

    return new Observable((subscriber) => {
      tenantContext.run({ tenantId }, () => {
        next.handle().subscribe(subscriber);
      });
    });
  }
}
```

---

## Prisma Service com RLS

```typescript
// src/database/prisma.service.ts
import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { tenantContext } from '../common/interceptors/tenant-context.interceptor';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
    
    // Middleware para setar tenant_id em cada query
    this.$use(async (params, next) => {
      const store = tenantContext.getStore();
      
      if (store?.tenantId) {
        // Setar variável de sessão para RLS
        await this.$executeRaw`SELECT set_config('app.current_tenant_id', ${store.tenantId}, TRUE)`;
      }
      
      return next(params);
    });
  }
}
```

---

## Validação de Propriedade de Recursos

```typescript
// src/common/guards/resource-owner.guard.ts
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class ResourceOwnerGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userTenantId = request.user?.tenantId;
    const resourceTenantId = request.resource?.tenantId;

    if (resourceTenantId && resourceTenantId !== userTenantId) {
      throw new ForbiddenException('Acesso negado a este recurso');
    }

    return true;
  }
}
```
