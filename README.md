# Finance Tracker

A full-stack personal finance app: accounts, transactions, budgets, recurring rules, savings goals, debts, shared households, reports and an optional AI assistant. Built with Next.js 16, Mantine, Better Auth, Prisma and PostgreSQL.

Live demo: https://finance-tracker-gamma-steel.vercel.app (sign up with any email; data is stored in a free-tier database)

## Features

- Accounts with balance history and reconciliation, transfers and scheduled transfers
- Transactions with categories, tags, splits and file attachments
- Budgets (overall and per category) with in-app notifications
- Recurring transaction rules processed by a cron endpoint
- Savings goals and debt tracking
- Import and export: CSV, OFX and PDF
- Multi-currency with historical exchange rates
- Stock portfolio tracking (Pakistan Stock Exchange symbols and quotes)
- Households (shared finances) and share links
- Insights and reports, plus an AI assistant (OpenAI, optional)
- API keys and a public `v1` transactions endpoint
- Email and password and Google sign-in via Better Auth, audit log, admin area

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Mantine, TanStack Query, Better Auth, Prisma 7 with the `pg` adapter, PostgreSQL, Vitest and Playwright.

## Quick start

```bash
npm install
cp .env.example .env      # fill in DATABASE_URL and BETTER_AUTH_SECRET
npx prisma db push      # the committed migrations do not include the initial schema
npm run db:seed           # optional demo data
npm run dev
```

Open http://localhost:3000.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | yes | Auth secret, at least 32 characters (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | yes | Public URL of the app |
| `NEXT_PUBLIC_APP_URL` | yes | Public URL used in links |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | no | Enables the AI assistant |
| `CRON_SECRET` | no | Bearer token for `/api/cron/process-recurring` and `/api/cron/sync-psx` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | Google sign-in |
| `STRIPE_SECRET_KEY` | no | Premium checkout stub |
| `ADMIN_EMAILS` | no | Comma-separated admin emails |

## Scripts

`npm run dev`, `build`, `start`, `lint`, `test` (Vitest), `test:e2e` (Playwright), `db:migrate`, `db:seed`, `db:studio`.

## Deploy

Any Node host with PostgreSQL works (Vercel plus a hosted Postgres is the simplest). Run `prisma db push` against the production database and schedule the cron endpoints with the `CRON_SECRET` bearer token. See `docs/BACKUP.md` for backup notes.

## License

MIT, see [LICENSE](LICENSE).

Built by [Waseem Anjum](https://fabwaseem.com).
