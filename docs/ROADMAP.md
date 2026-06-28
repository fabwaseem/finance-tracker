# Financial Tracker — Product Roadmap & TODOs

**Honest status audit** (not everything below is fully done — see markers).

Legend: ✅ Done · 🟡 Partial (API or backend only) · ⬜ Missing / stub

Last updated: June 2026

---

## Phase 1 — Finish the Foundation

- ✅ Wire `proxy.ts` as Next.js middleware for `/dashboard/*` route protection
- ✅ Recurring transactions — full stack
- ✅ Transaction tags (form + filter API)
- ✅ Budget notifications (in-app)
- 🟡 Weekly digest toggle (preference field; no email cron)
- ✅ Date range filters on transactions page
- ✅ Account detail page (balance history, reconciliation UI)
- ✅ Mobile nav: More drawer

---

## Phase 2 — Power User Features

- ✅ Import / Export — CSV, PDF, OFX
- ✅ Split transactions — API + form UI
- ✅ Transaction attachments — API + edit form upload UI
- ✅ Account reconciliation — API + account detail UI
- ✅ Savings goals — `/dashboard/goals`
- ✅ Debt tracking — `/dashboard/debt`
- 🟡 Net worth timeline (snapshot only; no historical series)
- ✅ Custom categories hierarchy — parentId
- ✅ Multi-budget views
- ✅ Rollover budgets — computed from prior month unused
- ✅ Scheduled transfers — API + `/dashboard/scheduled-transfers`

---

## Phase 3 — Insights & Analytics

- ✅ Cash flow forecast — `/dashboard/insights`
- ✅ Spending anomalies
- ✅ Category trends (insights UI)
- ✅ Income vs expense ratio chart
- ✅ Merchant/payee grouping
- ✅ Year-in-review report
- ✅ FIRE / savings rate calculator
- ✅ Tax deductible summary
- ✅ Expense flow visualization

---

## Phase 4 — UX & Delight

- 🟡 Icon picker (categories; accounts still text-only)
- ✅ Keyboard shortcuts (`g` + letter, `?` → settings)
- ✅ Quick-add transaction on dashboard
- ⬜ Swipe actions on mobile transaction cards
- ✅ Onboarding wizard
- 🟡 PWA (manifest + SW register; icon assets missing)
- ⬜ Localization UI (locale pref only; no translated strings)
- ⬜ Custom dashboard widgets UI
- ✅ Chart animations

---

## Phase 5 — Security, Accounts & Collaboration

- ✅ Password change — `/dashboard/settings/security`
- ⬜ Email verification flow
- ✅ Forgot / reset password pages
- ⬜ OAuth account linking UI
- ✅ Delete account + export — `/dashboard/settings/delete`
- ⬜ Two-factor authentication (schema only)
- ✅ Session management — `/dashboard/settings/sessions`
- 🟡 Shared household (basic page + API)
- ✅ Share links — create in `/dashboard/settings/integrations`
- ⬜ Audit log UI (API only)

---

## Phase 6 — Platform & Scale

- ✅ Extended currencies + FX cache
- 🟡 Historical exchange rates (model + stub)
- ✅ API keys UI + `/api/v1/transactions`
- ⬜ Zapier docs
- ⬜ Bank sync stub page only
- ⬜ Stripe checkout stub
- ✅ Admin panel — `ADMIN_EMAILS` guard + stats
- 🟡 Rate limiting (insights route only)

---

## AI Features (OpenAI)

- ✅ Natural language transaction entry
- ✅ Receipt OCR, SMS parser, auto-categorization, duplicates
- ✅ Finance chat, weekly summary, budget coach
- ✅ Bill detection, anomalies, savings tips, cash-flow forecast
- ✅ AI toggle in settings (`OPENAI_API_KEY` required)

---

## Tests

- ✅ Unit tests: 15 tests (currency, balance, budget rollover, admin, preferences, recurring, amount-words)
- ✅ Playwright smoke: login + forgot-password pages (`npm run test:e2e`)
- ⬜ Full integration / authenticated E2E flows

---

## Previously overstated

The roadmap was previously marked "All complete" — that was incorrect. Items above reflect the current codebase after the June 2026 audit pass.

---

## New Routes

| Route | Purpose |
|-------|---------|
| `/dashboard/recurring` | Recurring rules |
| `/dashboard/scheduled-transfers` | Scheduled account transfers |
| `/dashboard/goals` | Savings goals |
| `/dashboard/debt` | Debt tracking |
| `/dashboard/import-export` | CSV/PDF import export |
| `/dashboard/ai` | AI assistant hub |
| `/dashboard/insights` | Analytics & forecasts |
| `/dashboard/settings/security` | Password change |
| `/dashboard/settings/sessions` | Active sessions |
| `/dashboard/settings/integrations` | API keys & share links |
| `/dashboard/settings/delete` | Delete account |
| `/dashboard/household` | Shared household |
| `/dashboard/bank-sync` | Bank connect stub |
| `/dashboard/admin` | Admin panel (ADMIN_EMAILS) |
| `/dashboard/accounts/[id]` | Account detail + reconciliation |
| `/forgot-password` | Request password reset |
| `/reset-password` | Reset with token |
| `/share/[token]` | Read-only shared report |

---

*Run `npm run test` and `npm run build` after pulling. Run `npx prisma migrate deploy` on new environments.*
