# Oficina IA

SaaS de gestão de oficina mecânica com IA. Monorepo (Turborepo + npm workspaces) com backend NestJS e app mobile React Native (Expo).

Arquitetura completa (mapa de domínios/tabelas do produto e roadmap de fases): [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md).
Ideias de produto ainda não agendadas, com recomendação técnica de cada uma: [`docs/BACKLOG-PRODUTO.md`](docs/BACKLOG-PRODUTO.md).
Situação da IA no produto (pausada por decisão do cliente): [`docs/IA.md`](docs/IA.md).

## Estrutura

```
apps/api/       NestJS + Prisma + PostgreSQL
apps/mobile/    React Native (Expo) + NativeWind
packages/shared Tipos e enums compartilhados (Role, contratos de auth)
packages/config tsconfig/eslint compartilhados
```

## Pré-requisitos

- Node 22 (ver `.nvmrc`)
- Docker Desktop (Postgres local)
- Android Studio com um emulador configurado, **ou** o app **Expo Go** no celular (mesma rede Wi-Fi do PC)

## Setup inicial (uma vez)

```bash
npm install

# copie os .env de exemplo e ajuste se necessário
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/mobile/.env.example apps/mobile/.env

docker compose up -d postgres

cd apps/api
npx prisma migrate dev
npx prisma db seed
cd ../..
```

O seed cria 1 oficina + 3 usuários de teste (senha `oficina123` para todos):

| Papel | E-mail |
|---|---|
| Proprietário | proprietario@oficina.dev |
| Gestor | gestor@oficina.dev |
| Mecânico | mecanico@oficina.dev |

## Rodando em desenvolvimento

**Backend** (porta 3000):
```bash
cd apps/api
npm run dev
```

**Mobile:**

Ajuste `apps/mobile/.env` (`EXPO_PUBLIC_API_URL`) antes de rodar:
- Emulador Android: `http://10.0.2.2:3000`
- Celular físico (Expo Go, mesma Wi-Fi do PC): `http://<IP_LOCAL_DO_PC>:3000` (ver `ipconfig`)

```bash
cd apps/mobile
npx expo start        # abre com Expo Go (celular) ou pressione "a" para emulador
# ou, para build nativo local no emulador Android:
npx expo run:android
```

Ou, a partir da raiz, `npm run dev` sobe backend e mobile juntos via Turborepo.

## Fase atual

**F1, F2, F3 e F5 concluídas** (auth/RBAC, cadastro cliente/veículo, OS/Kanban, controle de tempo, peças/compras, chat da OS, auditoria financeira e alertas). **F4 parcial** (falta financeiro por OS). Alertas ainda só dentro do app — push fica pra quando o app migrar de Expo Go pra um dev client. IA pausada por decisão do cliente — ver [`docs/IA.md`](docs/IA.md). Roadmap completo e próximos passos em [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md).
