# Tempo Time Tracker

<p align="center">
  <strong>A focused, single-user time tracking app for client work.</strong>
</p>

<p align="center">
  Track timers, weekly timesheets, clients, projects, expenses, budgets, exports, public report links, and a companion Chrome extension.
</p>

<p align="center">
  <a href="https://tempo-time-tracker.zach-5f6.workers.dev">Live Worker</a>
  ·
  <a href="#features">Features</a>
  ·
  <a href="#cloudflare-deployment">Deploy</a>
  ·
  <a href="#chrome-extension">Extension</a>
</p>

## Features

Tempo is built for the everyday workflow of client service work: start a timer, clean up the week, export clean reports, and keep budgets visible.

| Area | What it does |
| --- | --- |
| Time tracking | Start and stop timers, add manual entries, edit weekly timesheets inline, and preserve raw seconds for auditability. |
| Clients and projects | Manage clients, project codes, billing type, rates, budget alerts, task assignments, and archive states. |
| Reports | Filter by date, client, project, task, and billable state. Export CSV/PDF or create client-safe share links. |
| Expenses | Log billable or non-billable expenses with private Supabase Storage receipts. |
| Dashboard | See current timers, monthly totals, billable splits, and projects nearing budget limits. |
| Chrome extension | Track time from a Manifest V3 popup backed by the same Supabase project. |

## Stack

- Next.js App Router, TypeScript, and React 19
- shadcn/ui style primitives with Tailwind CSS v4
- Supabase Auth, Postgres, Row Level Security, Storage, and Vault
- Server Actions with zod validation
- `@react-pdf/renderer` for server-side PDF exports
- OpenNext for Cloudflare Workers deployment
- Plain Manifest V3 extension in `extension/`

## Local Setup

Install dependencies:

```bash
npm install
```

Create `.env.local` with the Supabase bootstrap credentials:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Run the app:

```bash
npm run dev
```

Open `http://localhost:3000`, sign up with email/password, then create tasks, clients, and projects before tracking time.

## Supabase

Local Supabase:

```bash
npx supabase start
npx supabase db reset
```

Linked remote project:

```bash
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase db push
```

The migrations create the app schema, RLS policies, profile sign-up trigger, private receipt bucket policies, Vault helper RPC, placeholder Vault secrets, and report share links.

## Secrets

Tempo uses a split secrets model:

- Bootstrap credentials live in `.env.local` locally and in the hosting platform for production.
- Runtime application secrets belong in Supabase Vault.
- Cloudflare deployment credentials belong in your shell or CI secret store.

See [SECRETS.md](./SECRETS.md) for the full model.

## Reports And Client Links

The Reports tab supports normal internal reporting plus shareable client links. A shared report stores:

- Date, client, project, task, billable, and grouping filters
- Whether the public link shows raw or rounded hours
- Whether amounts and expenses are shown

Public report pages intentionally label the visible time column as `Hours`, even when the shared report uses rounded values.

## Chrome Extension

The extension uses the same Supabase project and the signed-in user's Auth token.

```bash
npm --prefix extension run build
```

Then load `extension/dist/` unpacked from `chrome://extensions`.

Update `extension/config.js` with the same Supabase URL and publishable key used by the web app. The extension can start and stop timers, write to `time_entries`, and keep the toolbar badge in sync with the running timer.

## Cloudflare Deployment

Cloudflare Workers deployment is configured through `wrangler.jsonc` and `open-next.config.ts`.

```bash
npm run cf:typegen
npm run cf:build
npm run cf:deploy
```

The Cloudflare build path uses Webpack explicitly because the current OpenNext/Next 16 adapter path is more reliable that way:

```bash
next build --webpack && opennextjs-cloudflare build --skipNextBuild
```

`wrangler.jsonc` contains deploy-safe public Supabase variables and the Cloudflare account ID. Keep `CLOUDFLARE_API_TOKEN` out of source control. Set `SUPABASE_SERVICE_ROLE_KEY` as a Cloudflare Worker secret.

Current Worker:

```text
https://tempo-time-tracker.zach-5f6.workers.dev
```

## Verification

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm --prefix extension run build
```

For Cloudflare:

```bash
npm run cf:build
```

## Project Notes

- Raw seconds are stored on time entries; rounding is applied when displaying, exporting, or sharing reports.
- Locked entries cannot be edited or deleted.
- Private receipt files are scoped by user ID in Supabase Storage.
- Shared report links are opaque-token URLs loaded server-side; clients do not need an account.
