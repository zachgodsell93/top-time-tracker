-- Optional local seed for Supabase Vault placeholders.
-- Do not source NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, or
-- SUPABASE_SERVICE_ROLE_KEY here; those are bootstrap credentials.
select vault.create_secret(
  'replace-me',
  'EXAMPLE_THIRD_PARTY_API_KEY',
  'Placeholder for future non-Supabase application secrets.'
)
where not exists (
  select 1 from vault.decrypted_secrets
  where name = 'EXAMPLE_THIRD_PARTY_API_KEY'
);

select vault.create_secret(
  'replace-me',
  'REPORT_SIGNING_SECRET',
  'Placeholder signing secret for future report delivery integrations.'
)
where not exists (
  select 1 from vault.decrypted_secrets
  where name = 'REPORT_SIGNING_SECRET'
);
