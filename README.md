<div align="center">

# 📅 Plataforma de Agendamento Multi-Tenant

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)

**Sistema completo de agendamento online com arquitetura multi-tenant, permitindo que múltiplas empresas utilizem a mesma plataforma de forma totalmente isolada.**

[Funcionalidades](#-funcionalidades) •
[Tecnologias](#-tecnologias) •
[Instalação](#️-instalação) •
[Uso](#-uso) •
[API](#-api) •
[Documentação](#-documentação) •
[Licença](#-licença)

</div>

---

## 📋 Sobre o Projeto

A **Plataforma de Agendamento Multi-Tenant** é uma solução SaaS completa para gerenciamento de agendamentos. Cada empresa (tenant) possui seu próprio ambiente isolado com:

- ✅ Serviços personalizados
- ✅ Clientes próprios
- ✅ Configurações independentes
- ✅ Link único de agendamento
- ✅ Dashboard administrativo completo

### 🎯 Casos de Uso

- **Barbearias e Salões de Beleza**
- **Clínicas e Consultórios**
- **Estúdios de Tatuagem**
- **Personal Trainers**
- **Qualquer negócio que trabalhe com agendamentos**

---

## ✨ Funcionalidades

### Para o Dono do Negócio (Dashboard)
- 📊 **Dashboard Completo** - Visão geral do negócio com métricas
- 📅 **Gestão de Agendamentos** - Visualizar, criar, editar e cancelar
- 🛠️ **Serviços** - Cadastrar serviços com duração e preço
- 👥 **Clientes** - Base de clientes com histórico
- ⏰ **Horários** - Configurar dias e horários de funcionamento
- 🔗 **Link Único** - Link personalizado para clientes agendarem
- 🌙 **Tema Claro/Escuro** - Interface adaptável

### Para o Cliente
- 🔐 **Área do Cliente** - Login e cadastro próprio
- 📱 **Agendamento Online** - Interface intuitiva e responsiva
- 📋 **Meus Agendamentos** - Histórico e próximos agendamentos
- ❌ **Cancelamento** - Cancelar agendamentos facilmente
- 🔄 **Reagendamento** - Remarcar horários

### Recursos Técnicos
- 🏢 **Multi-Tenancy** - Isolamento completo entre empresas
- 🌍 **Timezone** - Suporte a diferentes fusos horários
- 📧 **Notificações** - Sistema de emails (Resend)
- 📆 **Google Calendar** - Integração para sincronização
- 🔒 **Autenticação JWT** - Segurança robusta
- 📱 **Responsivo** - Funciona em qualquer dispositivo

---

## 🚀 Tecnologias

### Backend (API)

| Tecnologia | Versão | Descrição |
|------------|--------|-----------|
| **NestJS** | 10.3 | Framework Node.js progressivo |
| **Prisma** | 5.8 | ORM moderno para TypeScript |
| **SQLite** | 3 | Banco de dados (desenvolvimento) |
| **JWT** | - | Autenticação segura |
| **Redis** | - | Cache e filas (BullMQ) |
| **Swagger** | 7.2 | Documentação da API |

### Frontend (Web)

| Tecnologia | Versão | Descrição |
|------------|--------|-----------|
| **Next.js** | 14.1 | Framework React full-stack |
| **React** | 18.2 | Biblioteca UI |
| **TypeScript** | 5.3 | Tipagem estática |
| **TailwindCSS** | 3.4 | Framework CSS utilitário |
| **Radix UI** | - | Componentes acessíveis |

### Ferramentas e Infraestrutura

| Tecnologia | Descrição |
|------------|-----------|
| **Turborepo** | Monorepo build system |
| **Docker** | Containerização |
| **npm** | Gerenciador de pacotes |

---

## 📦 Estrutura do Projeto

```
plataforma-agendamento/
├── 📁 apps/
│   ├── 📁 api/                    # Backend NestJS
│   │   ├── 📁 prisma/             # Schema e migrations
│   │   └── 📁 src/
│   │       ├── 📁 appointments/   # Módulo de agendamentos
│   │       ├── 📁 auth/           # Autenticação
│   │       ├── 📁 availability/   # Disponibilidade
│   │       ├── 📁 customers/      # Clientes
│   │       ├── 📁 services/       # Serviços
│   │       ├── 📁 tenants/        # Multi-tenancy
│   │       └── 📁 users/          # Usuários
│   │
│   └── 📁 web/                    # Frontend Next.js
│       ├── 📁 app/
│       │   ├── 📁 dashboard/      # Área do dono
│       │   ├── 📁 cliente/        # Área do cliente
│       │   └── 📁 agendar/        # Página de agendamento
│       ├── 📁 components/         # Componentes React
│       └── 📁 contexts/           # Contextos (Theme, etc)
│
├── 📁 docs/                       # Documentação técnica
├── 📁 packages/                   # Pacotes compartilhados
├── 📄 docker-compose.yml          # Configuração Docker
├── 📄 turbo.json                  # Configuração Turborepo
└── 📄 package.json                # Dependências raiz
```

---

## 🛠️ Instalação

### Pré-requisitos

- **Node.js** 18.0 ou superior
- **npm** ou **yarn**
- **Docker** (opcional, para Redis)

### Passo a Passo

1. **Clone o repositório**
```bash
git clone https://github.com/RyanTeodoro2005/Plataforma-de-Agendamento-Multi-Tenant.git
cd Plataforma-de-Agendamento-Multi-Tenant
```

2. **Instale as dependências**
```bash
npm install
```

3. **Configure as variáveis de ambiente**

Crie o arquivo `apps/api/.env`:
```env
# Database
DATABASE_URL="file:./dev.db"

# JWT
JWT_SECRET="sua-chave-secreta-aqui"

# Server
PORT=3001

# Email (Resend)
RESEND_API_KEY="sua-api-key"
EMAIL_FROM="noreply@seudominio.com"

# Google Calendar (opcional)
GOOGLE_CLIENT_ID="seu-client-id"
GOOGLE_CLIENT_SECRET="seu-client-secret"
GOOGLE_REDIRECT_URI="http://localhost:3001/api/google-calendar/callback"
```

Crie o arquivo `apps/web/.env`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

4. **Configure o banco de dados**
```bash
# Gerar cliente Prisma
npm run db:generate

# Criar tabelas
npm run db:push

# Popular com dados de exemplo
npm run db:seed
```

5. **Inicie o projeto**
```bash
# Iniciar API e Web simultaneamente
npm run dev
```

---

## 🎮 Uso

### URLs de Acesso

| Serviço | URL | Descrição |
|---------|-----|-----------|
| **Frontend** | http://localhost:3000 | Interface web |
| **API** | http://localhost:3001 | Backend REST |
| **Swagger** | http://localhost:3001/api/docs | Documentação API |
| **Prisma Studio** | http://localhost:5555 | Interface do banco |

### Credenciais de Teste (após seed)

**Dono do Negócio:**
- Email: `admin@rbbarber.com`
- Senha: `123456`

**Cliente:**
- Email: `cliente@teste.com`

### Fluxo de Uso

1. **Dono do Negócio:**
   - Acesse `http://localhost:3000/login`
   - Faça login com as credenciais
   - Configure serviços, horários e veja agendamentos
   - Copie o link de agendamento para compartilhar

2. **Cliente:**
   - Acesse o link compartilhado (ex: `http://localhost:3000/agendar/rbbarber`)
   - Faça login ou crie uma conta
   - Escolha o serviço, data e horário
   - Confirme o agendamento

---

## 📡 API

### Endpoints Principais

#### Autenticação
```
POST /api/auth/login              # Login do dono
POST /api/auth/register           # Registro de novo tenant
POST /api/customers/auth/login    # Login do cliente
POST /api/customers/auth/register # Registro do cliente
```

#### Agendamentos
```
GET    /api/appointments          # Listar agendamentos
POST   /api/appointments          # Criar agendamento
GET    /api/appointments/:id      # Buscar agendamento
PATCH  /api/appointments/:id      # Atualizar agendamento
DELETE /api/appointments/:id      # Cancelar agendamento
```

#### Serviços
```
GET    /api/services              # Listar serviços
POST   /api/services              # Criar serviço
PATCH  /api/services/:id          # Atualizar serviço
DELETE /api/services/:id          # Remover serviço
```

#### Disponibilidade
```
GET /api/availability/slots/:slug # Horários disponíveis
GET /api/business-hours           # Horários de funcionamento
PUT /api/business-hours           # Atualizar horários
```

### Documentação Completa

Acesse `http://localhost:3001/api/docs` para a documentação interativa do Swagger.

---

## 📚 Documentação

A pasta `/docs` contém documentação técnica detalhada:

| Documento | Descrição |
|-----------|-----------|
| [01-ARCHITECTURE.md](docs/01-ARCHITECTURE.md) | Arquitetura do sistema |
| [02-DATABASE-MULTITENANCY.md](docs/02-DATABASE-MULTITENANCY.md) | Modelo de dados e multi-tenancy |
| [03-CALENDAR-TIMEZONE.md](docs/03-CALENDAR-TIMEZONE.md) | Calendário e fusos horários |
| [04-NOTIFICATIONS.md](docs/04-NOTIFICATIONS.md) | Sistema de notificações |
| [05-METRICS-DASHBOARD.md](docs/05-METRICS-DASHBOARD.md) | Métricas e dashboard |
| [06-GOOGLE-CALENDAR.md](docs/06-GOOGLE-CALENDAR.md) | Integração Google Calendar |
| [07-VALIDATIONS-EDGE-CASES.md](docs/07-VALIDATIONS-EDGE-CASES.md) | Validações e casos especiais |
| [08-ENVIRONMENT-CONFIG.md](docs/08-ENVIRONMENT-CONFIG.md) | Configuração de ambiente |

---

## 🗄️ Modelo de Dados

```
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│   Tenant    │──────<│    User     │       │  Customer   │
│  (Empresa)  │       │ (Funcionário)│       │  (Cliente)  │
└─────────────┘       └─────────────┘       └─────────────┘
       │                     │                     │
       │                     └──────────┬──────────┘
       │                                │
       ▼                                ▼
┌─────────────┐                 ┌─────────────┐
│   Service   │────────────────>│ Appointment │
│  (Serviço)  │                 │(Agendamento)│
└─────────────┘                 └─────────────┘
       │
       │
┌─────────────┐       ┌─────────────┐
│BusinessHours│       │ BlockedTime │
│  (Horários) │       │ (Bloqueios) │
└─────────────┘       └─────────────┘
```

---

## 🐳 Docker

Para executar com Docker:

```bash
# Subir containers (Redis)
docker-compose up -d

# Verificar status
docker-compose ps

# Parar containers
docker-compose down
```

---

## 🧪 Scripts Disponíveis

```bash
# Desenvolvimento
npm run dev           # Inicia API e Web
npm run dev:api       # Inicia apenas API
npm run dev:web       # Inicia apenas Web

# Build
npm run build         # Build de produção

# Banco de Dados
npm run db:generate   # Gera cliente Prisma
npm run db:migrate    # Executa migrations
npm run db:push       # Sincroniza schema
npm run db:studio     # Abre Prisma Studio
npm run db:seed       # Popula dados de teste

# Qualidade
npm run lint          # Verifica código
```

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Faça um Fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

---

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

```
MIT License

Copyright (c) 2024 Ryan Teodoro

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 👤 Autor

**Ryan Teodoro**

- GitHub: [@RyanTeodoro2005](https://github.com/RyanTeodoro2005)

---

## 🙏 Agradecimentos

- [NestJS](https://nestjs.com/) - Framework backend
- [Next.js](https://nextjs.org/) - Framework frontend
- [Prisma](https://www.prisma.io/) - ORM
- [TailwindCSS](https://tailwindcss.com/) - Estilização
- [Radix UI](https://www.radix-ui.com/) - Componentes

---

<div align="center">

**⭐ Se este projeto te ajudou, considere dar uma estrela!**

Made with ❤️ by [Ryan Teodoro](https://github.com/RyanTeodoro2005)

</div>
