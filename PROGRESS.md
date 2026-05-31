# Progress

## Goal 0 - Scaffold, Supabase, Auth, Theming

- [x] Next.js App Router TypeScript project scaffolded
- [x] shadcn/ui installed with sky primary theme tokens
- [x] Supabase CLI config and migrations committed under `supabase/`
- [x] Tables, RLS, owner policies, profile sign-up trigger, receipt bucket policies
- [x] Email/password sign-up, login, logout, protected routes through Next proxy
- [x] Vault helper and secret split documented in `SECRETS.md`
- [x] Authenticated shell with sidebar and top bar

## Goal 1 - Clients

- [x] Client list with archived filter
- [x] Create, edit, archive/restore client
- [x] Client detail with associated projects
- [x] Activity log writes on client changes

## Goal 2 - Projects & Tasks

- [x] Reusable task CRUD
- [x] Project create/edit with billing type, rate/fixed fee, budget, alert, color
- [x] Project task assignment with rate/billable overrides
- [x] Project list shows client, billing, budget usage
- [x] Project edits keep historical entry rate snapshots
- [x] Non-billable and fixed-fee validation hides irrelevant fields

## Goal 3 - Time Tracking

- [x] Screenshot-style project/task/notes/clock/start/cancel UI
- [x] Start/stop timer with one running timer enforced
- [x] Live ticking timer persisted from DB state
- [x] Manual add/edit/delete entries
- [x] Rounding settings with raw seconds preserved
- [x] Billable defaults from project/task and per-entry override
- [x] Locked entries blocked in server actions

## Goal 4 - Weekly Timesheet

- [x] Week grid by project/task and configured week start
- [x] Daily, row, weekly, billable, and non-billable totals
- [x] Previous, next, this week navigation
- [x] Cell sheet with add/edit entries
- [x] Add-row control

## Goal 5 - Reports

- [x] Filters for dates, client, project, task, billable
- [x] Group by client, project, task, or day
- [x] Summary cards
- [x] CSV export with raw and rounded hours
- [x] PDF export generated server-side
- [x] Exports apply active rounding settings

## Goal 6 - Budgets & Dashboard

- [x] Project detail budget usage and alert states
- [x] Monthly reset budget calculations
- [x] Dashboard totals, splits, timers, and budget warnings

## Goal 7 - Chrome Extension

- [x] MV3 extension in `extension/`
- [x] Popup login stored in `chrome.storage.local`
- [x] Project/task/notes/clock/start/stop popup UI
- [x] Writes to shared `time_entries`
- [x] Toolbar badge for running timer
- [x] Logged-out/offline/configuration handling
- [x] Load-unpacked README

## Optional Goals

- [x] Expenses with private receipt storage and signed URLs
- [x] Expenses included in CSV/PDF reports
- [x] Activity log UI
- [x] In-app timer/no-time-logged reminders

## Verification

- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm run test`
- [x] `npm run build`
- [x] `npm --prefix extension run build`
- [x] Supabase migration SQL validated against a temporary local Postgres cluster with Supabase auth/storage/vault stubs
- [x] Supabase migration applied against a real linked project
- [x] Generated Supabase types synced from the linked project
- [x] Vault helper smoke-tested through service-role-only RPC
- [x] Cloudflare Worker deployed through OpenNext
