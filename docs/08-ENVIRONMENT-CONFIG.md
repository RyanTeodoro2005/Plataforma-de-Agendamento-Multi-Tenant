# Variáveis de Ambiente e Configuração

## Arquivo .env.example

```bash
# ============================================
# APLICAÇÃO
# ============================================
NODE_ENV=development
PORT=3001
API_URL=http://localhost:3001
FRONTEND_URL=http://localhost:3000

# ============================================
# BANCO DE DADOS
# ============================================
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/scheduling_db?schema=public"

# Para conexão com pool (produção)
DATABASE_POOL_URL="postgresql://postgres:postgres@localhost:5432/scheduling_db?schema=public&connection_limit=10"

# ============================================
# AUTENTICAÇÃO
# ============================================
JWT_SECRET=sua-chave-secreta-muito-segura-aqui-min-32-chars
JWT_EXPIRES_IN=7d

# NextAuth (frontend)
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=outra-chave-secreta-para-nextauth

# ============================================
# REDIS (Filas BullMQ)
# ============================================
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# URL completa (alternativa)
REDIS_URL=redis://localhost:6379

# ============================================
# EMAIL (Resend)
# ============================================
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxxxxx
EMAIL_FROM="Agendamentos <noreply@seudominio.com>"

# Alternativa: SendGrid
# SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxx

# ============================================
# GOOGLE CALENDAR
# ============================================
GOOGLE_CLIENT_ID=xxxxxxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxx
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/callback/google

# ============================================
# STORAGE (Opcional - para logos)
# ============================================
# AWS S3
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=us-east-1
AWS_S3_BUCKET=scheduling-uploads

# Ou Cloudflare R2
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=scheduling-uploads
R2_ENDPOINT=https://xxxx.r2.cloudflarestorage.com

# ============================================
# MONITORAMENTO (Opcional)
# ============================================
SENTRY_DSN=https://xxxx@sentry.io/xxxx

# ============================================
# RATE LIMITING
# ============================================
RATE_LIMIT_TTL=60
RATE_LIMIT_MAX=100
```

---

## Configuração Centralizada (NestJS)

```typescript
// src/config/app.config.ts
import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3001,
  apiUrl: process.env.API_URL || 'http://localhost:3001',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
}));
```

```typescript
// src/config/database.config.ts
import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
  url: process.env.DATABASE_URL,
  poolUrl: process.env.DATABASE_POOL_URL,
}));
```

```typescript
// src/config/auth.config.ts
import { registerAs } from '@nestjs/config';

export default registerAs('auth', () => ({
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
}));
```

```typescript
// src/config/redis.config.ts
import { registerAs } from '@nestjs/config';

export default registerAs('redis', () => ({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT, 10) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  url: process.env.REDIS_URL,
}));
```

```typescript
// src/config/email.config.ts
import { registerAs } from '@nestjs/config';

export default registerAs('email', () => ({
  resendApiKey: process.env.RESEND_API_KEY,
  from: process.env.EMAIL_FROM || 'noreply@example.com',
}));
```

```typescript
// src/config/google.config.ts
import { registerAs } from '@nestjs/config';

export default registerAs('google', () => ({
  clientId: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  redirectUri: process.env.GOOGLE_REDIRECT_URI,
}));
```

---

## Módulo de Configuração

```typescript
// src/config/config.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import * as Joi from 'joi';

import appConfig from './app.config';
import databaseConfig from './database.config';
import authConfig from './auth.config';
import redisConfig from './redis.config';
import emailConfig from './email.config';
import googleConfig from './google.config';

@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      load: [
        appConfig,
        databaseConfig,
        authConfig,
        redisConfig,
        emailConfig,
        googleConfig,
      ],
      validationSchema: Joi.object({
        NODE_ENV: Joi.string()
          .valid('development', 'production', 'test')
          .default('development'),
        PORT: Joi.number().default(3001),
        DATABASE_URL: Joi.string().required(),
        JWT_SECRET: Joi.string().min(32).required(),
        REDIS_HOST: Joi.string().default('localhost'),
        REDIS_PORT: Joi.number().default(6379),
        RESEND_API_KEY: Joi.string().required(),
        GOOGLE_CLIENT_ID: Joi.string().required(),
        GOOGLE_CLIENT_SECRET: Joi.string().required(),
      }),
      validationOptions: {
        abortEarly: true,
      },
    }),
  ],
})
export class ConfigModule {}
```

---

## Docker Compose (Desenvolvimento)

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: scheduling_postgres
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: scheduling_db
    ports:
      - '5432:5432'
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U postgres']
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: scheduling_redis
    ports:
      - '6379:6379'
    volumes:
      - redis_data:/data
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 5s
      timeout: 5s
      retries: 5

  # Opcional: Interface para Redis
  redis-commander:
    image: rediscommander/redis-commander:latest
    container_name: scheduling_redis_commander
    environment:
      REDIS_HOSTS: local:redis:6379
    ports:
      - '8081:8081'
    depends_on:
      - redis

  # Opcional: Interface para PostgreSQL
  pgadmin:
    image: dpage/pgadmin4:latest
    container_name: scheduling_pgadmin
    environment:
      PGADMIN_DEFAULT_EMAIL: admin@admin.com
      PGADMIN_DEFAULT_PASSWORD: admin
    ports:
      - '5050:80'
    depends_on:
      - postgres

volumes:
  postgres_data:
  redis_data:
```

---

## Scripts de Inicialização

```json
// package.json (raiz do monorepo)
{
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "start": "turbo run start",
    "lint": "turbo run lint",
    "test": "turbo run test",
    
    "db:generate": "cd apps/api && npx prisma generate",
    "db:migrate": "cd apps/api && npx prisma migrate dev",
    "db:migrate:prod": "cd apps/api && npx prisma migrate deploy",
    "db:seed": "cd apps/api && npx prisma db seed",
    "db:studio": "cd apps/api && npx prisma studio",
    "db:reset": "cd apps/api && npx prisma migrate reset",
    
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "docker:logs": "docker-compose logs -f"
  }
}
```

---

## Configuração Next.js (Frontend)

```typescript
// apps/web/next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  // Variáveis públicas (acessíveis no browser)
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },

  // Reescrever chamadas de API para o backend
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${process.env.API_URL}/:path*`,
      },
    ];
  },

  // Headers de segurança
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'origin-when-cross-origin' },
        ],
      },
    ];
  },

  images: {
    domains: ['lh3.googleusercontent.com'], // Para avatares do Google
  },
};

module.exports = nextConfig;
```

---

## Variáveis de Ambiente Frontend

```bash
# apps/web/.env.local

# Públicas (acessíveis no browser)
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Privadas (apenas server-side)
API_URL=http://localhost:3001

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=sua-chave-secreta-nextauth

# Google OAuth (para NextAuth)
GOOGLE_CLIENT_ID=xxxxxxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxx
```

---

## Checklist de Deploy

### Produção

- [ ] `NODE_ENV=production`
- [ ] `JWT_SECRET` com pelo menos 64 caracteres aleatórios
- [ ] `NEXTAUTH_SECRET` diferente do JWT_SECRET
- [ ] `DATABASE_URL` apontando para banco de produção
- [ ] SSL/TLS habilitado no banco de dados
- [ ] `REDIS_PASSWORD` configurado
- [ ] Domínio configurado no `GOOGLE_REDIRECT_URI`
- [ ] Email verificado no Resend/SendGrid
- [ ] Rate limiting configurado
- [ ] Logs centralizados (Sentry, LogRocket, etc.)
- [ ] Backups automáticos do banco de dados
- [ ] Monitoramento de uptime

### Segurança

- [ ] Todas as variáveis sensíveis em secrets manager
- [ ] CORS configurado apenas para domínios permitidos
- [ ] Headers de segurança configurados
- [ ] Rate limiting por IP e por tenant
- [ ] Validação de entrada em todos os endpoints
- [ ] Sanitização de dados antes de salvar
- [ ] Logs de auditoria para ações sensíveis
