# Finance Tracker

Personal finance app built with Next.js 16, Mantine, Better Auth, Prisma, and PostgreSQL.

## Setup

```bash
npm install
cp .env.example .env
npx prisma migrate deploy
npm run db:seed   # optional demo data
npm run dev
```

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Yes | Min 32 chars (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | Yes | App URL (e.g. `http://localhost:3000`) |
| `OPENAI_API_KEY` | For AI | OpenAI API key for AI features |
| `CRON_SECRET` | For cron | Bearer token for `/api/cron/process-recurring` |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth |
| `STRIPE_SECRET_KEY` | Optional | Premium checkout stub |
| `ADMIN_EMAILS` | Optional | Comma-separated admin emails |

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run test` — unit tests (Vitest)
- `npm run db:migrate` — run migrations
- `npm run db:seed` — seed demo data

## Features

Accounts, transactions, categories, budgets (overall + recurring), recurring rules, savings goals, debt tracking, import/export, AI assistant (OpenAI), insights, reports, multi-currency with exchange rates.

## Backup

See [docs/BACKUP.md](docs/BACKUP.md).
