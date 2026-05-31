# Build Prompt: "Tempo" — A Harvest-style Time Tracking App

> Paste this whole document into Claude Code as the project brief. Each **Goal** below is
> structured for the `/goal` workflow with explicit deliverables/acceptance criteria so you
> can track completion feature by feature. Work through goals in order; later goals depend on
> earlier schema and auth being in place.

---

## 1. Project Overview

Build a single-user (designed to extend to multi-user later) time tracking web app modeled on
Harvest's time-tracking software (`getharvest.com/features/time-tracking-software`), plus a
companion Chrome extension for quick timer start/stop.

**The product, in one line:** track billable and non-billable hours against clients and
projects, see a weekly timesheet, watch budgets in real time, and export hours to CSV and PDF.

### Tech stack (non-negotiable)
- **Next.js** (App Router, TypeScript, Server Components where sensible, Server Actions for mutations)
- **shadcn/ui** for *all* UI components — do not hand-roll components that shadcn provides
- **Tailwind CSS** (comes with shadcn)
- **Supabase** for auth, Postgres database, and Storage (receipt uploads)
- **Supabase Vault** for application secrets (see Section 4 — there is an important caveat)
- **Chrome Extension** (Manifest V3) sharing the same Supabase backend

### Design direction
- Primary colour: **light blue**. Use `sky` as the Tailwind/shadcn primary palette
  (e.g. `sky-500` for primary actions, `sky-50/100` for surfaces, `sky-600` for hover).
  Set this in `globals.css` via the shadcn CSS variables so the whole app themes from one place.
- Clean, calm, lots of whitespace, Harvest-like simplicity. The timer and weekly grid are the hero surfaces.
- Light mode first; wire up dark mode tokens but don't over-invest in it for v1.

---

## 2. Feature Summary (what we're building)

**Required (from spec):**
1. Time tracking — start/stop timer **and** manual entry, with configurable **hour rounding**
2. Weekly view — grid of days showing hours per day, click into any day/entry to edit
3. Projects — created with a billing type: **hourly budget**, **fixed fee**, or **non-billable**
4. Reports — generate **CSV** and **PDF** exports of hours
5. Clients — create clients and attach them to projects

**Added from reviewing Harvest (include these — they're small and high-value):**
6. **Billable vs non-billable** flag on entries + per-project/per-task **rates**, so reports show $ amounts
7. **Budget tracking** — real-time "used vs budgeted" with a progress bar and an **alert threshold** (e.g. warn at 80%)
8. **Dashboard** — today/this week totals, billable vs non-billable split, active timers
9. **Tasks** — reusable tasks (e.g. "Development", "Design", "Meeting") assignable to projects, matching the screenshot's Project → Task structure
10. **Expenses** (optional, uses Storage) — log an expense against a project and attach a receipt image
11. **Timer reminders** (optional) — gentle nudge if a timer has run too long / no time logged today
12. **Activity log** — simple audit list of created/edited/deleted time entries

> The provided screenshot shows the timer-start UI: a **Project / Task** picker
> (`Metrics That Matter → [MTM-PP-2905] MTM 30 Prepaid`), a second dropdown
> (`Website/Development`), an optional **Notes** field, a running clock (`0:00`), and
> **Start timer** / **Cancel** buttons. Replicate this exact layout for the "new time entry" UI
> in both the web app and the extension.

---

## 3. Data Model

Create these tables in Postgres via Supabase migrations (use the Supabase CLI; commit migration
files). Enable **Row Level Security on every table** and write policies scoping rows to the
owning `user_id` (so the design already works when multi-user is added later).

- **profiles** — `id` (FK → `auth.users`), `full_name`, `default_hourly_rate`,
  `rounding_increment_minutes` (0 = off; e.g. 6, 15), `rounding_mode` (`nearest|up|down`),
  `currency` (default `AUD`), `week_start_day` (default Monday), `created_at`.
- **clients** — `id`, `user_id`, `name`, `contact_name`, `email`, `currency`, `archived`, `created_at`.
- **projects** — `id`, `user_id`, `client_id` (nullable), `name`, `code` (e.g. `MTM-PP-2905`),
  `billing_type` (`hourly|fixed_fee|non_billable`), `default_hourly_rate` (nullable),
  `fixed_fee_amount` (nullable), `budget_type` (`hours|fees|none`), `budget_amount` (nullable),
  `budget_resets_monthly` (bool), `budget_alert_pct` (default 80), `is_billable_default` (bool),
  `color`, `notes`, `archived`, `created_at`.
- **tasks** — `id`, `user_id`, `name`, `is_billable_default`, `default_hourly_rate` (nullable), `archived`.
- **project_tasks** — join table: `id`, `project_id`, `task_id`, `hourly_rate` (override, nullable),
  `is_billable` (override, nullable). A project's available tasks come from here.
- **time_entries** — `id`, `user_id`, `project_id`, `task_id`, `spent_date` (date),
  `notes`, `started_at` (timestamptz, nullable), `ended_at` (timestamptz, nullable),
  `is_running` (bool), `seconds` (int, raw tracked seconds), `is_billable` (bool),
  `hourly_rate_snapshot` (numeric — captured at entry time so historical rate changes don't rewrite past money), `locked` (bool), `created_at`, `updated_at`.
  - Only one running entry per user at a time — enforce in the start-timer Server Action.
- **expenses** *(optional goal)* — `id`, `user_id`, `project_id`, `category`, `amount`,
  `notes`, `receipt_path` (Storage object path), `spent_date`, `is_billable`, `created_at`.
- **activity_log** — `id`, `user_id`, `entity_type`, `entity_id`, `action`
  (`created|updated|deleted`), `summary`, `created_at`.

**Rounding rule:** always store raw `seconds`. Compute rounded hours at *display/report time*
from `profiles.rounding_increment_minutes` + `rounding_mode`. Never destroy the raw value.

---

## 4. Secrets: Supabase Vault (read carefully)

The goal is to keep application secrets in **Supabase Vault** rather than scattered across
`.env` files. There is an unavoidable **bootstrapping caveat** — implement it this way:

- **Bootstrap credentials cannot be sourced only from Vault** (the app needs them *to reach* Supabase in the
  first place): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and the
  server-only `SUPABASE_SERVICE_ROLE_KEY`.
  - **Local dev:** keep these three (and only these) in `.env.local`, git-ignored.
  - **Production:** set these three in the **hosting platform's environment variable UI**
    (e.g. Vercel project settings) — not in a committed file.
- **All other application secrets** (any third-party API keys added later, signing secrets, etc.)
  live in **Supabase Vault**. Read them at runtime in server code via a small helper that selects
  from `vault.decrypted_secrets`, using the service-role client. Cache per request; never expose
  Vault secrets to the client bundle.
- Provide a documented `getSecret(name: string)` server-only utility and a seed
  migration/script that inserts the expected secret names into Vault with placeholder values.
- Add a short `SECRETS.md` explaining this split so future-you isn't confused.

The public Supabase URL and publishable key may be mirrored into Vault for Supabase-side jobs or
operational reference, but do not remove them from application environment variables.

---

## 5. Goals & Deliverables

Use these as `/goal` entries. Each lists **Deliverables** (acceptance criteria). A goal is
"done" only when every box can be checked.

### Goal 0 — Project scaffold, Supabase, auth, theming
**Deliverables**
- [ ] Next.js (App Router + TS) project initialised; shadcn/ui installed and configured
- [ ] `sky` set as the primary colour through shadcn CSS variables in `globals.css`
- [ ] Supabase project linked; CLI migrations set up; `supabase/` committed
- [ ] All tables from Section 3 created via migration with RLS enabled + owner policies
- [ ] Supabase Auth working: email/password sign-up, login, logout, protected routes via middleware
- [ ] `profiles` row auto-created on sign-up (DB trigger)
- [ ] Secrets split implemented exactly per Section 4, incl. `getSecret()` helper + `SECRETS.md`
- [ ] App shell: sidebar nav (Dashboard, Timesheet, Projects, Clients, Reports, Settings), top bar, responsive layout — all shadcn

### Goal 1 — Clients
**Deliverables**
- [ ] List clients (table) with archived filter
- [ ] Create / edit / archive client (shadcn Dialog + Form + zod validation)
- [ ] Client detail shows associated projects
- [ ] Activity log entries written on create/edit/archive

### Goal 2 — Projects & Tasks
**Deliverables**
- [ ] Reusable Tasks CRUD (name, default billable, default rate)
- [ ] Create project with: client, name, code, **billing type** (`hourly` / `fixed_fee` / `non_billable`),
      rate or fixed-fee amount as appropriate, **budget type** (`hours`/`fees`/`none`) + budget amount,
      monthly-reset toggle, alert threshold %, colour
- [ ] Assign tasks to a project with optional per-project rate/billable overrides
- [ ] Project list with client, billing type, budget usage at a glance
- [ ] Edit / archive project; rate changes do NOT retroactively alter past entries (snapshots)
- [ ] Validation: non-billable projects hide rate fields; fixed-fee hides hourly rate, etc.

### Goal 3 — Time tracking (timer + manual entry + rounding)
**Deliverables**
- [ ] "New entry" UI matching the screenshot: Project picker → Task picker → Notes → clock → Start/Cancel
- [ ] Start/stop **timer** writing a running `time_entry`; only one running timer per user enforced
- [ ] Live-ticking timer display; persists across refresh (reads running entry from DB)
- [ ] **Manual entry**: add/edit an entry with date, project, task, duration (accepts `1:30` and `1.5`), notes, billable toggle
- [ ] **Rounding** settings in Settings (increment + mode); rounded hours shown everywhere, raw seconds preserved
- [ ] Billable flag defaults from task/project but is overridable per entry
- [ ] Delete entry (with confirm); locked entries can't be edited; activity log written

### Goal 4 — Weekly timesheet view
**Deliverables**
- [ ] Week grid: rows = project/task combos, columns = Mon–Sun (respect `week_start_day`)
- [ ] Per-day totals, per-row totals, weekly total (rounded per settings)
- [ ] Prev/next week navigation + "this week"
- [ ] Click a day cell → see/add/edit entries for that project/task/day (Sheet or Dialog)
- [ ] Add-row control to start tracking a new project/task for the week
- [ ] Billable vs non-billable subtotal for the week

### Goal 5 — Reports + CSV & PDF export
**Deliverables**
- [ ] Report page with filters: date range, client, project, task, billable/non-billable
- [ ] Group-by toggle (by client, by project, by task, by day)
- [ ] On-screen summary: total hours, billable hours, billable amount ($), non-billable hours
- [ ] **CSV export** of the filtered/grouped rows (correct headers, raw + rounded hours, amounts)
- [ ] **PDF export** of the same report (use `@react-pdf/renderer` server-side; branded header,
      filter summary, totals) — generated on the server and downloaded
- [ ] Exports respect the active rounding settings

### Goal 6 — Budgets & dashboard
**Deliverables**
- [ ] Project detail shows budget usage: used vs budgeted (hours or fees), progress bar, % used
- [ ] Visual alert state when usage ≥ `budget_alert_pct` (e.g. amber) and ≥100% (red)
- [ ] Monthly-reset budgets compute usage within the current month
- [ ] Dashboard: today + this-week totals, billable/non-billable split, list of running/recent timers, projects nearing budget

### Goal 7 — Chrome extension (Manifest V3)
**Deliverables**
- [ ] MV3 extension in `/extension`, separate build, sharing the same Supabase project
- [ ] Popup login (Supabase auth) with session stored in `chrome.storage`; reflects web-app session where possible
- [ ] Popup UI mirrors the screenshot: Project/Task pickers, Notes, clock, Start/Stop
- [ ] Start/stop timer writes to the same `time_entries` table; shows currently running timer on open
- [ ] Badge on the toolbar icon shows running state / elapsed time
- [ ] Graceful handling when logged out or offline
- [ ] README with load-unpacked install instructions

### Goal 8 *(optional)* — Expenses with receipt storage
**Deliverables**
- [ ] Supabase Storage bucket (private) + RLS for receipts
- [ ] Add expense against a project (category, amount, date, billable) with image upload
- [ ] Receipts viewable via short-lived signed URLs; never public
- [ ] Expenses included in reports/CSV/PDF as a separate section

### Goal 9 *(optional)* — Reminders & activity log UI
**Deliverables**
- [ ] Activity log page listing recent create/edit/delete actions
- [ ] Reminder logic: flag if a timer has run > X hours, or no time logged today (in-app banner)

---

## 6. Conventions & Quality Bar
- TypeScript strict; shared types generated from the Supabase schema (`supabase gen types`)
- Mutations via **Server Actions**; validate all input with **zod**
- Money handled as integer cents or `numeric` — never floats for currency
- Every table has RLS; never use the service-role key in client code
- Keep components in shadcn idioms; extract a `lib/time.ts` for duration parse/format/rounding and unit-test it
- Commit per goal with a clear message; update a top-level `PROGRESS.md` checklist as goals complete
- After each goal, run a quick smoke test and note what was verified

## 7. Suggested build order
`Goal 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7`, then optional `8 → 9`. Don't start the extension (Goal 7)
until time entries (Goal 3) are solid, since the extension reuses that exact flow.

## 8. Deliverables at the very end
- [ ] Running Next.js app covering Goals 0–7
- [ ] Loadable Chrome extension
- [ ] `README.md` (setup, env/Vault model, run, deploy), `SECRETS.md`, `PROGRESS.md`
- [ ] Committed Supabase migrations and generated types
