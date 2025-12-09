# Sistema de Agendamento Multi-Tenant - Documentação Técnica

## Visão Geral

Sistema SaaS de agendamento de serviços para empresas de pequeno e médio porte (clínicas, barbearias, consultores) com:

- **Multi-tenancy** com isolamento total de dados (Row-Level Security)
- **Gestão de calendário** com prevenção de conflitos em tempo real
- **Múltiplos fusos horários** (armazenamento em UTC, exibição local)
- **Notificações por email** (confirmação, lembretes, cancelamento)
- **Dashboard de métricas** (atendimentos realizados vs. cancelados)
- **Sincronização bidirecional** com Google Calendar

---

## Índice da Documentação

| Documento | Descrição |
|-----------|-----------|
| [01-ARCHITECTURE.md](./01-ARCHITECTURE.md) | Estrutura do projeto, tech stack, padrões de projeto |
| [02-DATABASE-MULTITENANCY.md](./02-DATABASE-MULTITENANCY.md) | Schema Prisma, Row-Level Security, isolamento de dados |
| [03-CALENDAR-TIMEZONE.md](./03-CALENDAR-TIMEZONE.md) | Gestão de calendário, fusos horários, prevenção de conflitos |
| [04-NOTIFICATIONS.md](./04-NOTIFICATIONS.md) | Sistema de emails, templates, filas de lembretes |
| [05-METRICS-DASHBOARD.md](./05-METRICS-DASHBOARD.md) | Queries de métricas, componentes de dashboard |
| [06-GOOGLE-CALENDAR.md](./06-GOOGLE-CALENDAR.md) | Integração OAuth, sincronização bidirecional |
| [07-VALIDATIONS-EDGE-CASES.md](./07-VALIDATIONS-EDGE-CASES.md) | Validações, tratamento de erros, edge cases |
| [08-ENVIRONMENT-CONFIG.md](./08-ENVIRONMENT-CONFIG.md) | Variáveis de ambiente, Docker, deploy |

---

## Tech Stack

| Camada | Tecnologia |
|--------|------------|
| **Frontend** | Next.js 14 (App Router) + React 18 + TypeScript |
| **UI** | Tailwind CSS + shadcn/ui + Lucide Icons |
| **Backend** | NestJS + TypeScript |
| **Banco de Dados** | PostgreSQL 15+ com Row-Level Security |
| **ORM** | Prisma |
| **Autenticação** | NextAuth.js + JWT |
| **Email** | Resend |
| **Filas** | BullMQ + Redis |
| **Integração** | Google Calendar API |

---

## Quick Start

### 1. Pré-requisitos

- Node.js 18+
- Docker e Docker Compose
- Conta no [Resend](https://resend.com) para emails
- Projeto no [Google Cloud Console](https://console.cloud.google.com) com Calendar API

### 2. Setup

```bash
# Clonar repositório
git clone https://github.com/RyanTeodoro2005/Plataforma-de-Agendamento-Multi-Tenant.git
cd Plataforma-de-Agendamento-Multi-Tenant

# Instalar dependências
npm install

# Subir banco e Redis
docker-compose up -d

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com suas credenciais

# Rodar migrations
npm run db:migrate

# Iniciar em desenvolvimento
npm run dev
```

### 3. Acessar

- **Frontend**: http://localhost:3000
- **API**: http://localhost:3001
- **Prisma Studio**: `npm run db:studio`

---

## Arquitetura de Alto Nível

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                 │
│                    Next.js + React + Tailwind                    │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Dashboard  │  │   Agenda    │  │  Booking    │              │
│  │   Metrics   │  │  Calendar   │  │   Page      │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                          BACKEND                                 │
│                         NestJS API                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │    Auth     │  │Appointments │  │   Google    │              │
│  │   Module    │  │   Module    │  │  Calendar   │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
│         │                │                │                      │
│         ▼                ▼                ▼                      │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              Tenant Context (AsyncLocalStorage)          │    │
│  │                    Row-Level Security                    │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
       ┌───────────┐   ┌───────────┐   ┌───────────┐
       │PostgreSQL │   │   Redis   │   │  Google   │
       │   + RLS   │   │  (Filas)  │   │ Calendar  │
       └───────────┘   └───────────┘   └───────────┘
```

---

## Fluxos Principais

### Criar Agendamento

```
Cliente acessa /{slug} → Seleciona serviço → Escolhe horário disponível
                                                      │
                                                      ▼
                                          ┌─────────────────────┐
                                          │ Validar conflitos   │
                                          │ (transação + lock)  │
                                          └─────────────────────┘
                                                      │
                              ┌────────────────────────┼────────────────────────┐
                              ▼                        ▼                        ▼
                    ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
                    │ Criar no banco  │    │ Enviar email    │    │ Sync Google     │
                    │                 │    │ confirmação     │    │ Calendar        │
                    └─────────────────┘    └─────────────────┘    └─────────────────┘
                                                      │
                                                      ▼
                                          ┌─────────────────────┐
                                          │ Agendar lembrete    │
                                          │ (BullMQ)            │
                                          └─────────────────────┘
```

### Sincronização Google Calendar

```
┌─────────────────────────────────────────────────────────────────┐
│                    SISTEMA → GOOGLE                              │
│                                                                  │
│  Agendamento criado/atualizado/cancelado                        │
│         │                                                        │
│         ▼                                                        │
│  GoogleCalendarService.createEvent/updateEvent/deleteEvent      │
│         │                                                        │
│         ▼                                                        │
│  Evento criado/atualizado/removido no Google Calendar           │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    GOOGLE → SISTEMA                              │
│                                                                  │
│  Cron job a cada 5 minutos                                      │
│         │                                                        │
│         ▼                                                        │
│  GoogleCalendarService.syncFromGoogle (incremental sync)        │
│         │                                                        │
│         ▼                                                        │
│  Eventos novos → BlockedTime                                    │
│  Eventos deletados → Cancelar agendamento                       │
│  Eventos modificados → Resolver conflito                        │
└─────────────────────────────────────────────────────────────────┘
```

---

## Segurança

### Multi-Tenancy

1. **Tenant ID em todas as tabelas** - Cada registro pertence a um tenant
2. **Row-Level Security (RLS)** - PostgreSQL garante isolamento mesmo com bugs
3. **Middleware de contexto** - AsyncLocalStorage propaga tenant_id
4. **Validação de propriedade** - Guards verificam acesso a recursos

### Autenticação

1. **JWT com refresh tokens** - Tokens de curta duração
2. **Verificação de tenant em cada request** - Middleware obrigatório
3. **Rate limiting** - Por IP e por tenant
4. **Sanitização de entrada** - class-validator em todos os DTOs

---

## Próximos Passos

1. [ ] Implementar estrutura de pastas conforme `01-ARCHITECTURE.md`
2. [ ] Configurar Prisma e rodar migrations (`02-DATABASE-MULTITENANCY.md`)
3. [ ] Implementar autenticação e guards de tenant
4. [ ] Criar módulo de agendamentos com validações
5. [ ] Configurar Resend e templates de email
6. [ ] Implementar integração Google Calendar
7. [ ] Criar dashboard de métricas
8. [ ] Testes e deploy

---

## Contribuição

1. Crie uma branch: `git checkout -b feature/nome-da-feature`
2. Commit suas mudanças: `git commit -m 'feat: descrição'`
3. Push para a branch: `git push origin feature/nome-da-feature`
4. Abra um Pull Request

---

## Licença

MIT
