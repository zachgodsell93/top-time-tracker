# Secrets Model

Tempo uses a split secrets model.

## Bootstrap credentials

These cannot live in Supabase Vault because the app needs them before it can connect to Supabase:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

For local development, put only those values in `.env.local`. For production, set them in the hosting platform environment variable UI.

## Vault secrets

All other application secrets belong in Supabase Vault. Server code reads them with `getSecret(name)` from `src/lib/secrets.ts`, which selects from `vault.decrypted_secrets` using the service-role client and React request caching.

The migrations and seed file add placeholder Vault names:

- `EXAMPLE_THIRD_PARTY_API_KEY`
- `REPORT_SIGNING_SECRET`

Do not expose Vault values to Client Components, browser code, or the Chrome extension. The extension uses only the public anon key and the signed-in user's Supabase Auth token.
