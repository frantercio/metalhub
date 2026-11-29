# MetalHub - Marketplace Vertical de Metalurgia

> Onde a indústria encontra soldadores certificados

Marketplace vertical especializado em soldagem, caldeiraria e inspeção industrial. Conecta profissionais certificados (AWS CWI, ASME IX, Petrobras, Shell, Equinor, ABS, DNV) com a indústria de óleo & gás, naval, estrutural e offshore.

## 🚀 Stack Tecnológica

- **Monorepo**: Turborepo
- **Frontend**: Next.js 14 (App Router) + React 18 + TypeScript
- **Backend**: NestJS (API) + Next.js API Routes
- **Database**: PostgreSQL + Prisma ORM + PostGIS
- **Search**: Meilisearch
- **Cache/Queue**: Redis + BullMQ
- **Auth**: JWT + SMS (Twilio) + Magic Link
- **Payments**: Stripe + Mercado Pago
- **Real-time**: Socket.io
- **UI**: Tailwind CSS + Radix UI + shadcn/ui
- **Deploy**: Vercel (web) + Railway/Render (API) + Docker

## 📁 Estrutura do Monorepo

```
metalhub/
├── apps/
│   ├── web/                 # Next.js 14 (App Router)
│   ├── api/                 # NestJS API (BFF)
│   └── admin/               # Painel Admin
├── packages/
│   ├── db/                  # Prisma Schema + Client
│   ├── auth/                # JWT + SMS + Magic Link
│   ├── matching/            # Engine de Matchmaking
│   ├── payments/            # Stripe + Mercado Pago
│   ├── notifications/       # Email, SMS, Push, WhatsApp
│   ├── search/              # Meilisearch + PostGIS
│   └── ui/                  # Design System (Tailwind + Radix)
├── turbo.json
├── docker-compose.yml
└── package.json
```

## 🎯 Diferenciais Técnicos

### Matchmaking Inteligente
- 15+ critérios técnicos (processos, materiais, posições, espessuras, certificações)
- Experiência setorial (Offshore, Naval, Estrutural, Vasos Pressão, etc.)
- Geo-localização com PostGIS
- Diversificação de resultados (evita mesma empresa/região)

### Perfis Técnicos Completos
- Certificações validadas (AWS CWI, ASME IX, ISO 9606, NR10/13/33/35, Petrobras, Shell, Equinor, ABS, DNV)
- WPS/PQR, ensaios NDT, equipamentos próprios
- Vídeo de apresentação, portfólio fotográfico
- Histórico de projetos por setor

### Modelo Pay-per-Lead
- Sem mensalidade
- Profissionais compram moedas para desbloquear leads
- 100% do valor do serviço fica com o profissional
- Saque via Stripe/MP com taxa de 5%

## 🛠️ Setup Local

### Pré-requisitos
- Node.js 20+
- pnpm 9+
- Docker & Docker Compose
- PostgreSQL 16 (via Docker)

### Instalação

```bash
# Clone e entre no diretório
cd metalhub

# Instale dependências
pnpm install

# Configure variáveis de ambiente
cp .env.example .env
# Edite .env com suas credenciais

# Suba os containers
docker-compose up -d

# Gere o Prisma Client
pnpm db:generate

# Rode as migrations
pnpm db:migrate

# Popule o banco (seed)
pnpm db:seed

# Inicie em desenvolvimento
pnpm dev
```

### URLs Locais
- Web: http://localhost:3000
- API: http://localhost:4000
- Prisma Studio: `pnpm db:studio`
- Meilisearch: http://localhost:7700
- Mailpit (emails): http://localhost:8025

## 📦 Scripts Úteis

```bash
# Desenvolvimento
pnpm dev                 # Inicia todos os apps
pnpm dev --filter=web    # Apenas web
pnpm dev --filter=api    # Apenas API

# Build
pnpm build               # Build de produção
pnpm build:prod          # Build apenas apps de produção

# Database
pnpm db:generate         # Gera Prisma Client
pnpm db:push             # Push schema (dev)
pnpm db:migrate          # Roda migrations (dev)
pnpm db:migrate:prod     # Deploy migrations (prod)
pnpm db:studio           # Abre Prisma Studio
pnpm db:seed             # Popula banco com dados de teste

# Qualidade
pnpm lint                # ESLint em todo monorepo
pnpm format              # Prettier
pnpm typecheck           # TypeScript check

# Testes
pnpm test                # Todos os testes
pnpm test:watch          # Watch mode
```

## 🏗️ Arquitetura de Dados (Principais Models)

```
User (CLIENT | PROFESSIONAL | ADMIN)
├── ProfessionalProfile
│   ├── Certifications (AWS, ASME, ISO, NR, Petrobras, etc.)
│   ├── Processes (SMAW, GTAW, GMAW, FCAW, SAW, etc.)
│   ├── Materials (Carbon Steel, Stainless, Duplex, Ni Alloys, Ti)
│   ├── Positions (1G-6G, Restricted)
│   ├── Industries (Offshore, Naval, Structural, Pressure Vessels, etc.)
│   ├── Equipment (Inverters, SAW, Plasma, Laser, Robots, NDT)
│   └── Documents (CPF, CREA, Certificados, ASO, Exames)
├── ClientProfile
└── Wallet + Transactions

ServiceRequest (Pedidos)
├── Quotes (Orçamentos)
├── Messages (Chat)
├── Timeline (Rastreabilidade)
├── Documents
└── Reviews

Service (Serviços do Profissional)
└── Categorias técnicas (50+)
```

## 🔐 Autenticação

- **Passwordless SMS**: Telefone → SMS PIN 6 dígitos (45s cooldown)
- **Magic Link Email**: Link único com expiração 15min
- **JWT**: Access (15min) + Refresh (7d/30d) tokens
- **Cookies HttpOnly**: Secure, SameSite=Lax
- **Roles**: CLIENT, PROFESSIONAL, ADMIN

## 💳 Pagamentos

### Compra de Moedas
| Pacote | Moedas | Preço | Bônus |
|--------|--------|-------|-------|
| Iniciante | 10 | R$ 49,00 | 0 |
| Popular | 25 | R$ 119,00 | +2 |
| Profissional | 50 | R$ 229,00 | +5 |
| Enterprise | 100 | R$ 429,00 | +15 |
| Volume | 250 | R$ 999,00 | +50 |

### Custo por Lead (Moedas)
- Soldagem TIG/Laser/Robótica: 3-4
- Vasos Pressão/Trocadores: 4
- Inspeção CWI/NDT: 3-4
- Engenharia/Falha: 4
- Offshore/Subaquático: 4-5
- Básicos (MIG/MAG, Eletrodo): 2

### Saque
- Mínimo: 100 moedas (R$ 45,00)
- Taxa: 5%
- Conversão: 1 moeda = R$ 0,45

## 🔍 Search & Matching

- **Meilisearch**: Full-text search com facetas, geo, filtros
- **PostGIS**: Queries geoespaciais (raio, polígonos)
- **Matching Engine**: Hard filters → Scoring → Diversificação
- **Weights**: Técnico 50% + Setor 10% + Comercial 15% + Geo 10% + Reputação 10% + Comportamental 5%

## 📱 PWA & Mobile

- Manifest.json com shortcuts
- Service Worker (offline-first)
- Push notifications (OneSignal)
- Instalável como app nativo

## 🧪 Testes

```bash
# Unitários
pnpm test --filter=@metalhub/auth
pnpm test --filter=@metalhub/matching
pnpm test --filter=@metalhub/payments

# E2E (Playwright)
pnpm test:e2e
```

## 📦 Deploy

### Vercel (Web)
```bash
# Conecte o repo no Vercel
# Configure as env vars
# Deploy automático no push
```

### Railway/Render (API)
```bash
# Dockerfile incluso
# Configure env vars
# Health check: /api/health
```

### Database (Produção)
- PostgreSQL 16 + PostGIS (AWS RDS / Supabase / Neon)
- Connection pooling (PgBouncer)
- Backups automáticos
- Read replicas para search

## 📄 Licença

MIT License - veja [LICENSE](LICENSE)

---

**MetalHub** - Conectando a elite da metalurgia à indústria brasileira 🔥