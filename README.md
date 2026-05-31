# Tempo Time Tracker

Tempo is a single-user Harvest-style time tracking app built with Next.js App Router, shadcn/ui, Tailwind CSS, Supabase Auth/Postgres/Storage/Vault, and a Manifest V3 Chrome extension.

## Stack

- Next.js App Router + TypeScript
- shadcn/ui with Tailwind CSS v4 and sky primary tokens
- Supabase Auth, Postgres migrations, RLS, Storage receipts, Vault helper
- Server Actions for mutations with zod validation
- `@react-pdf/renderer` for server-side PDF exports
- Plain MV3 extension in `extension/`

## Environment

Create `.env.local` with only the Supabase bootstrap credentials:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

All other application secrets belong in Supabase Vault and are read server-side through `src/lib/secrets.ts`.

## Supabase

Local setup:

```bash
npx supabase start
npx supabase db reset
```

Remote setup:

```bash
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase db push
```

The migrations create the app schema, RLS policies, profile sign-up trigger, receipt bucket policies, and Vault placeholder secrets.

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`, sign up with email/password, then create tasks, clients, and projects before starting timers.

## Checks

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Chrome Extension

Update `extension/config.js` with the same Supabase URL and anon key, run `npm --prefix extension run build`, then load `extension/dist/` unpacked from `chrome://extensions`. The extension stores the Supabase session in `chrome.storage.local`, starts/stops timers in the same `time_entries` table, and updates the toolbar badge while a timer is running.

## Deployment

Set the three bootstrap Supabase variables in the hosting platform environment UI. Do not commit production secrets. Run `npx supabase db push` against the linked Supabase project before deploying the Next.js app.
