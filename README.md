<div align="center">

# 📅 Plataforma de Agendamento Multi-Tenant

### Sistema SaaS completo para gestão de agendamentos

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-10-red?style=for-the-badge&logo=nestjs)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue?style=for-the-badge&logo=postgresql)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)

<p align="center">
  <strong>Uma solução moderna e escalável para empresas de serviços gerenciarem seus agendamentos de forma eficiente.</strong>
</p>

[Funcionalidades](#-funcionalidades) •
[Tecnologias](#-tecnologias) •
[Instalação](#-instalação) •
[Uso](#-como-usar) •
[API](#-documentação-da-api) •
[Licença](#-licença)

</div>

---

## 📋 Sobre o Projeto

A **Plataforma de Agendamento Multi-Tenant** é um sistema SaaS (Software as a Service) desenvolvido para atender empresas de pequeno e médio porte que trabalham com agendamento de serviços, como:

- 💈 **Barbearias e Salões de Beleza**
- 🏥 **Clínicas e Consultórios**
- 🧘 **Estúdios de Yoga e Pilates**
- 👨‍💼 **Consultores e Profissionais Liberais**
- 🐕 **Pet Shops e Veterinárias**
- 🚗 **Oficinas e Lava-Rápidos**

### 🎯 Objetivo

Fornecer uma solução completa e moderna que permita:
- **Donos de negócios**: Gerenciar serviços, horários, clientes e agendamentos em um único lugar
- **Clientes**: Agendar serviços de forma rápida e intuitiva através de um link personalizado

---

## ✨ Funcionalidades

### Para Donos de Negócios (Dashboard)

| Funcionalidade | Descrição |
|----------------|-----------|
| 📊 **Dashboard Completo** | Visão geral do negócio com métricas e estatísticas |
| 📅 **Gestão de Agendamentos** | Visualize, crie e gerencie todos os agendamentos |
| 🛠️ **Cadastro de Serviços** | Configure serviços com nome, duração, preço e cor |
| ⏰ **Horários de Funcionamento** | Defina horários de trabalho para cada dia da semana |
| 👥 **Base de Clientes** | Histórico completo de todos os clientes |
| 🔗 **Link Personalizado** | URL única para compartilhar com clientes (ex: `/agendar/minha-empresa`) |
| ⚙️ **Configurações Avançadas** | Antecedência mínima/máxima, intervalo entre agendamentos |
| 📧 **Notificações por Email** | Confirmação e lembretes automáticos |
| 🌙 **Tema Claro/Escuro** | Interface adaptável às preferências do usuário |

### Para Clientes (Área do Cliente)

| Funcionalidade | Descrição |
|----------------|-----------|
| 🔐 **Login Simplificado** | Acesso rápido apenas com email |
| 📱 **Agendamento Intuitivo** | Processo em 3 etapas: Serviço → Data/Hora → Confirmação |
| 📋 **Meus Agendamentos** | Visualize agendamentos futuros e histórico |
| ❌ **Cancelamento** | Cancele agendamentos quando necessário |
| 🔄 **Reagendamento** | Agende novamente com facilidade |

### Recursos Técnicos

- ✅ **Multi-tenancy** com isolamento total de dados entre empresas
- ✅ **Prevenção de conflitos** de horários em tempo real
- ✅ **Suporte a múltiplos fusos horários**
- ✅ **API RESTful** documentada com Swagger
- ✅ **Filas assíncronas** para processamento de emails
- ✅ **Integração com Google Calendar** (bidirecional)
- ✅ **Design Responsivo** para desktop e mobile

---

## 🛠️ Tecnologias

### Frontend

| Tecnologia | Versão | Descrição |
|------------|--------|-----------|
| [Next.js](https://nextjs.org/) | 14.x | Framework React com SSR e App Router |
| [React](https://react.dev/) | 18.x | Biblioteca para interfaces de usuário |
| [TypeScript](https://www.typescriptlang.org/) | 5.x | Superset JavaScript com tipagem estática |
| [Tailwind CSS](https://tailwindcss.com/) | 3.x | Framework CSS utilitário |
| [Lucide React](https://lucide.dev/) | - | Biblioteca de ícones |

### Backend

| Tecnologia | Versão | Descrição |
|------------|--------|-----------|
| [NestJS](https://nestjs.com/) | 10.x | Framework Node.js para APIs escaláveis |
| [Prisma](https://www.prisma.io/) | 5.x | ORM moderno para TypeScript |
| [PostgreSQL](https://www.postgresql.org/) | 15.x | Banco de dados relacional |
| [Redis](https://redis.io/) | 7.x | Cache e filas de mensagens |
| [BullMQ](https://docs.bullmq.io/) | - | Gerenciamento de filas |

### Ferramentas e Infraestrutura

| Tecnologia | Descrição |
|------------|-----------|
| [Docker](https://www.docker.com/) | Containerização |
| [Docker Compose](https://docs.docker.com/compose/) | Orquestração de containers |
| [Swagger](https://swagger.io/) | Documentação da API |
| [Resend](https://resend.com/) | Serviço de envio de emails |
| [JWT](https://jwt.io/) | Autenticação via tokens |

---

## 📁 Estrutura do Projeto

```
plataforma-agendamento/
├── 📂 apps/
│   ├── 📂 api/                    # Backend NestJS
│   │   ├── src/
│   │   │   ├── auth/              # Autenticação JWT
│   │   │   ├── tenants/           # Gestão de empresas
│   │   │   ├── services/          # Serviços oferecidos
│   │   │   ├── appointments/      # Agendamentos
│   │   │   ├── customers/         # Clientes
│   │   │   ├── availability/      # Disponibilidade de horários
│   │   │   ├── business-hours/    # Horários de funcionamento
│   │   │   ├── notifications/     # Sistema de notificações
│   │   │   └── prisma/            # Configuração do Prisma
│   │   └── prisma/
│   │       └── schema.prisma      # Schema do banco de dados
│   │
│   └── 📂 web/                    # Frontend Next.js
│       ├── app/
│       │   ├── (auth)/            # Páginas de autenticação
│       │   ├── dashboard/         # Área do dono do serviço
│       │   ├── cliente/           # Área do cliente
│       │   └── agendar/           # Página pública de agendamento
│       ├── components/            # Componentes reutilizáveis
│       └── contexts/              # Contextos React (tema, etc.)
│
├── 📂 packages/
│   └── 📂 shared/                 # Tipos e utilitários compartilhados
│
├── 📂 docs/                       # Documentação técnica
│   ├── 01-ARCHITECTURE.md
│   ├── 02-DATABASE-MULTITENANCY.md
│   ├── 03-CALENDAR-TIMEZONE.md
│   ├── 04-NOTIFICATIONS.md
│   ├── 05-METRICS-DASHBOARD.md
│   ├── 06-GOOGLE-CALENDAR.md
│   ├── 07-VALIDATIONS-EDGE-CASES.md
│   └── 08-ENVIRONMENT-CONFIG.md
│
├── 📄 docker-compose.yml          # Configuração Docker
├── 📄 package.json                # Dependências do monorepo
└── 📄 README.md                   # Este arquivo
```

---

## 🚀 Instalação

### Pré-requisitos

Certifique-se de ter instalado em sua máquina:

- **Node.js** 18.x ou superior ([Download](https://nodejs.org/))
- **Docker** e **Docker Compose** ([Download](https://www.docker.com/))
- **Git** ([Download](https://git-scm.com/))

### Passo a Passo

#### 1. Clone o repositório

```bash
git clone https://github.com/RyanTeodoro2005/Plataforma-de-Agendamento-Multi-Tenant.git
cd Plataforma-de-Agendamento-Multi-Tenant
```

#### 2. Instale as dependências

```bash
npm install
```

#### 3. Configure as variáveis de ambiente

```bash
# Copie os arquivos de exemplo
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

Edite os arquivos `.env` conforme necessário:

**apps/api/.env:**
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/agendamento"
JWT_SECRET="sua-chave-secreta-aqui"
REDIS_HOST=localhost
REDIS_PORT=6379
RESEND_API_KEY="sua-api-key-resend"
```

**apps/web/.env:**
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

#### 4. Inicie os serviços com Docker

```bash
docker-compose up -d
```

Isso irá iniciar:
- PostgreSQL na porta 5432
- Redis na porta 6379

#### 5. Configure o banco de dados

```bash
# Gerar o cliente Prisma
npm run db:generate

# Executar as migrations
npm run db:migrate

# (Opcional) Visualizar o banco com Prisma Studio
npm run db:studio
```

#### 6. Inicie a aplicação

```bash
# Iniciar em modo desenvolvimento (API + Web)
npm run dev
```

---

## 💻 Como Usar

### Acessando a Aplicação

| Serviço | URL | Descrição |
|---------|-----|-----------|
| **Frontend** | http://localhost:3000 | Interface web |
| **API** | http://localhost:3001 | Backend REST |
| **Swagger** | http://localhost:3001/docs | Documentação da API |
| **Prisma Studio** | http://localhost:5555 | Interface do banco |

### Fluxo do Dono do Serviço

1. **Cadastro**: Acesse `/register` e crie sua conta informando dados da empresa
2. **Login**: Acesse `/login` com seu email e senha
3. **Dashboard**: Configure seus serviços, horários e visualize agendamentos
4. **Compartilhe**: Copie seu link único e envie para seus clientes

### Fluxo do Cliente

1. **Acesse o Link**: O cliente recebe o link do estabelecimento (ex: `/agendar/barbearia-joao`)
2. **Login/Cadastro**: Faz login ou cria conta com email
3. **Home**: Visualiza seus agendamentos e clica em "Agendar Agora"
4. **Agendamento**: Escolhe serviço → data → horário → confirma
5. **Confirmação**: Recebe confirmação por email

---

## 📚 Documentação da API

A API está documentada com Swagger e pode ser acessada em:

```
http://localhost:3001/docs
```

### Principais Endpoints

#### Autenticação
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/api/auth/register` | Registrar novo dono de serviço |
| POST | `/api/auth/login` | Login do dono de serviço |
| POST | `/api/customers/auth/register` | Registrar cliente |
| POST | `/api/customers/auth/login` | Login do cliente |

#### Serviços
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/services` | Listar serviços |
| POST | `/api/services` | Criar serviço |
| PATCH | `/api/services/:id` | Atualizar serviço |
| DELETE | `/api/services/:id` | Remover serviço |

#### Agendamentos
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/appointments` | Listar agendamentos |
| POST | `/api/appointments/public/:slug` | Criar agendamento (público) |
| PATCH | `/api/appointments/:id/status` | Atualizar status |

#### Disponibilidade
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/availability/slots/:slug` | Buscar horários disponíveis |
| GET | `/api/business-hours` | Horários de funcionamento |
| PUT | `/api/business-hours` | Atualizar horários |

---

## 🧪 Scripts Disponíveis

```bash
# Desenvolvimento
npm run dev              # Inicia API e Web em modo dev
npm run dev:api          # Inicia apenas a API
npm run dev:web          # Inicia apenas o Web

# Banco de Dados
npm run db:generate      # Gera o cliente Prisma
npm run db:migrate       # Executa migrations
npm run db:studio        # Abre o Prisma Studio
npm run db:seed          # Popula o banco com dados de teste

# Build
npm run build            # Build de produção
npm run build:api        # Build apenas da API
npm run build:web        # Build apenas do Web

# Testes
npm run test             # Executa testes
npm run test:e2e         # Testes end-to-end
```

---

## 🔧 Configuração Avançada

### Variáveis de Ambiente

#### Backend (apps/api/.env)

| Variável | Descrição | Exemplo |
|----------|-----------|---------|
| `DATABASE_URL` | URL de conexão PostgreSQL | `postgresql://user:pass@localhost:5432/db` |
| `JWT_SECRET` | Chave secreta para tokens JWT | `minha-chave-super-secreta` |
| `JWT_EXPIRES_IN` | Tempo de expiração do token | `7d` |
| `REDIS_HOST` | Host do Redis | `localhost` |
| `REDIS_PORT` | Porta do Redis | `6379` |
| `RESEND_API_KEY` | API Key do Resend para emails | `re_xxxxx` |
| `GOOGLE_CLIENT_ID` | Client ID do Google (opcional) | `xxxxx.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Client Secret do Google (opcional) | `GOCSPX-xxxxx` |

#### Frontend (apps/web/.env)

| Variável | Descrição | Exemplo |
|----------|-----------|---------|
| `NEXT_PUBLIC_API_URL` | URL da API | `http://localhost:3001` |

---

## 📖 Documentação Técnica

Para informações mais detalhadas, consulte a pasta `/docs`:

| Documento | Descrição |
|-----------|-----------|
| [01-ARCHITECTURE.md](./docs/01-ARCHITECTURE.md) | Arquitetura geral do sistema |
| [02-DATABASE-MULTITENANCY.md](./docs/02-DATABASE-MULTITENANCY.md) | Banco de dados e multi-tenancy |
| [03-CALENDAR-TIMEZONE.md](./docs/03-CALENDAR-TIMEZONE.md) | Gestão de calendário e fusos horários |
| [04-NOTIFICATIONS.md](./docs/04-NOTIFICATIONS.md) | Sistema de notificações |
| [05-METRICS-DASHBOARD.md](./docs/05-METRICS-DASHBOARD.md) | Métricas e dashboard |
| [06-GOOGLE-CALENDAR.md](./docs/06-GOOGLE-CALENDAR.md) | Integração com Google Calendar |
| [07-VALIDATIONS-EDGE-CASES.md](./docs/07-VALIDATIONS-EDGE-CASES.md) | Validações e casos especiais |
| [08-ENVIRONMENT-CONFIG.md](./docs/08-ENVIRONMENT-CONFIG.md) | Configuração de ambiente |

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Siga os passos abaixo:

1. Faça um Fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

### Padrões de Código

- Use TypeScript em todo o projeto
- Siga as convenções do ESLint configurado
- Escreva testes para novas funcionalidades
- Mantenha a documentação atualizada

---

## 📝 Licença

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

## 👨‍💻 Autor

<div align="center">

**Ryan Teodoro**

[![GitHub](https://img.shields.io/badge/GitHub-RyanTeodoro2005-181717?style=for-the-badge&logo=github)](https://github.com/RyanTeodoro2005)

</div>

---

## 🙏 Agradecimentos

- [Next.js](https://nextjs.org/) pela incrível framework
- [NestJS](https://nestjs.com/) pela arquitetura robusta
- [Prisma](https://www.prisma.io/) pelo ORM fantástico
- [Tailwind CSS](https://tailwindcss.com/) pelo sistema de estilos
- [Vercel](https://vercel.com/) pela inspiração em developer experience

---

<div align="center">

⭐ **Se este projeto te ajudou, considere dar uma estrela!** ⭐

</div>
