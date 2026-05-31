# Secrets Model

Tempo uses a split secrets model.

## Bootstrap credentials

These cannot live in Supabase Vault because the app needs them before it can connect to Supabase:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

For local development, put only those values in `.env.local`. For production, set them in the hosting platform environment variable UI.

The public Supabase URL and publishable key may be mirrored into Supabase Vault for Supabase-side jobs or operational reference, but the app still needs them in environment variables before it can connect to Supabase and read Vault.

On Cloudflare Workers, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are plain Wrangler vars, while `SUPABASE_SERVICE_ROLE_KEY` is a Worker secret.

## Vault secrets

All other application secrets belong in Supabase Vault. Server code reads them with `getSecret(name)` from `src/lib/secrets.ts`, which calls a service-role-only RPC that selects from `vault.decrypted_secrets` and uses React request caching.

The migrations and seed file add placeholder Vault names:

- `EXAMPLE_THIRD_PARTY_API_KEY`
- `REPORT_SIGNING_SECRET`

Operational reference values mirrored into the linked Supabase Vault:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`

`CLOUDFLARE_API_TOKEN` is for deployment automation only. Do not expose it to the app runtime or browser code.

Do not expose Vault values to Client Components, browser code, or the Chrome extension. The extension uses only the public publishable key and the signed-in user's Supabase Auth token.
