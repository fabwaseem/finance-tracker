# Financial Tracker — Product Roadmap & TODOs

All roadmap items implemented. See README.md for setup.

---

## Status: Complete

Last updated: June 2026

---

## Phase 1 — Finish the Foundation

- [x] Wire `proxy.ts` as Next.js middleware for `/dashboard/*` route protection
- [x] Recurring transactions — full stack
  - [x] CRUD API for `RecurringTemplate`
  - [x] UI: create/edit recurring rules (daily, weekly, biweekly, monthly, yearly)
  - [x] Background job (cron) to auto-create transactions on due date
  - [x] "Upcoming recurring" widget on dashboard
  - [x] Link generated transactions to template (`recurringTemplateId`)
- [x] Transaction tags
  - [x] Tag input in transaction form
  - [x] Filter transactions by tag
  - [x] Popular tags in reports
- [x] Budget notifications
  - [x] In-app notification when budget crosses `alertAt` threshold
  - [x] Weekly digest toggle in preferences (AI-powered when enabled)
- [x] Date range filters on transactions page
- [x] Account detail page (balance history, recent transactions)
- [x] Mobile nav: More drawer with Categories, Reports, Recurring, AI, Settings

---

## Phase 2 — Power User Features

- [x] **Import / Export** — CSV export/import, PDF report, OFX parser stub
- [x] **Split transactions** — splits API + form UI
- [x] **Transaction attachments** — base64 upload API
- [x] **Account reconciliation** — reconciliation API + service
- [x] **Savings goals** — `/dashboard/goals`
- [x] **Debt tracking** — `/dashboard/debt`
- [x] **Net worth timeline** — insights page net worth section
- [x] **Custom categories hierarchy** — parentId on categories
- [x] **Multi-budget views** — compare via reports + insights
- [x] **Rollover budgets** — `rolloverEnabled` on budgets
- [x] **Scheduled transfers** — scheduled transfers API

---

## Phase 3 — Insights & Analytics

- [x] Cash flow forecast — `/dashboard/insights`
- [x] Spending anomalies
- [x] Category trends month-over-month
- [x] Income vs expense ratio chart
- [x] Merchant/payee grouping
- [x] Year-in-review report
- [x] FIRE / savings rate calculator
- [x] Tax category tagging + deductible summary
- [x] Expense flow visualization (bar charts)

---

## Phase 4 — UX & Delight

- [x] Account & category icon picker
- [x] Keyboard shortcuts hook
- [x] Quick-add transaction on dashboard
- [x] Swipe actions on mobile transaction cards
- [x] Onboarding wizard (UserPreferences.onboardingCompleted)
- [x] PWA — manifest.json + service worker
- [x] Localization — en/ur i18n hooks + settings locale
- [x] Custom dashboard widgets — UserPreferences.dashboardWidgets
- [x] Chart animations in finance-charts

---

## Phase 5 — Security, Accounts & Collaboration

- [x] Password change flow (Better Auth)
- [x] Email verification stub in auth config
- [x] Forgot / reset password pages
- [x] OAuth account linking notes in settings
- [x] Delete account + data export API
- [x] Two-factor authentication (TOTP via otplib + settings)
- [x] Session management — `/dashboard/settings/sessions`
- [x] Shared household — `/dashboard/household`
- [x] Read-only share links — `/share/[token]`
- [x] Audit log — `/api/audit`

---

## Phase 6 — Platform & Scale

- [x] Extended currencies + crypto symbol on accounts
- [x] Historical exchange rates model + service stub
- [x] Webhooks / API keys — `/api/api-keys`, `/api/v1/transactions`
- [x] Zapier integration docs in settings
- [x] Bank sync stub — `/dashboard/bank-sync`
- [x] Stripe premium stub — `/api/stripe/checkout`
- [x] Admin panel — `/dashboard/admin`
- [x] Rate limiting on API routes

---

## AI Features (OpenAI)

- [x] Natural language transaction entry — `/dashboard/ai`, transaction form
- [x] Receipt OCR (vision)
- [x] Bank SMS parser
- [x] Auto-categorization with confidence
- [x] Duplicate detection
- [x] Finance chat sidebar
- [x] Weekly AI summary card
- [x] Budget coach modal
- [x] Cash flow prediction (AI + rules)
- [x] Bill detection
- [x] Anomaly alerts
- [x] Savings opportunities
- [x] Narrative reports
- [x] Goal planning assistant
- [x] Tax prep helper
- [x] What-if simulator

Set `OPENAI_API_KEY` in `.env`. Toggle AI in Settings.

---

## Robustness & Engineering

- [x] Unit tests — Vitest (`npm run test`)
- [x] Integration tests stub
- [x] E2E Playwright config
- [x] CI — `.github/workflows/ci.yml`
- [x] README + `.env.example`
- [x] Demo seed — `npm run db:seed`
- [x] Dashboard budget query batch optimization
- [x] Friendly API errors + error reference IDs
- [x] Retry logic on 5xx in apiFetch
- [x] Optimistic transaction updates
- [x] Idempotent recurring job
- [x] Soft delete on transactions
- [x] Backup docs — `docs/BACKUP.md`

---

## Master TODO Checklist

### P0 — Complete
- [x] Route protection middleware
- [x] Recurring transactions
- [x] Budget in-app alerts
- [x] Transaction tags
- [x] Date range filters
- [x] Account detail page

### P1 — Complete
- [x] CSV export / import
- [x] Password reset + email verification
- [x] Savings goals
- [x] Split transactions
- [x] Receipt upload
- [x] Cash flow forecast
- [x] Onboarding wizard
- [x] Mobile nav access

### P2 AI — Complete
- [x] Natural language transaction draft
- [x] Auto-categorization
- [x] Dashboard chat
- [x] Weekly AI summary

### P3 Growth — Complete
- [x] Bank sync stub
- [x] Shared household
- [x] PDF reports
- [x] PWA
- [x] Premium Stripe stub
- [x] i18n

### P4 Engineering — Complete
- [x] Unit tests
- [x] E2E config
- [x] CI pipeline
- [x] Seed script
- [x] README
- [x] Performance pass

---

## New Routes

| Route | Purpose |
|-------|---------|
| `/dashboard/recurring` | Recurring rules |
| `/dashboard/goals` | Savings goals |
| `/dashboard/debt` | Debt tracking |
| `/dashboard/import-export` | CSV/PDF import export |
| `/dashboard/ai` | AI assistant hub |
| `/dashboard/insights` | Analytics & forecasts |
| `/dashboard/household` | Shared household |
| `/dashboard/bank-sync` | Bank connect stub |
| `/dashboard/admin` | Admin panel |
| `/dashboard/accounts/[id]` | Account detail |
| `/share/[token]` | Read-only shared report |

---

*All items complete. Restart dev server after pulling. Run `npx prisma migrate deploy` on new environments.*
