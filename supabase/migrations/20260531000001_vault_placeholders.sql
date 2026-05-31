create extension if not exists supabase_vault with schema vault;

-- Supabase connection bootstrap keys must stay in .env.local / host env vars.
-- They cannot live in Vault because the app needs them before it can reach Supabase.
do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'vault' and p.proname = 'create_secret'
  ) then
    perform vault.create_secret(
      'replace-me',
      'EXAMPLE_THIRD_PARTY_API_KEY',
      'Placeholder for future non-Supabase application secrets.'
    )
    where not exists (
      select 1 from vault.decrypted_secrets
      where name = 'EXAMPLE_THIRD_PARTY_API_KEY'
    );

    perform vault.create_secret(
      'replace-me',
      'REPORT_SIGNING_SECRET',
      'Placeholder signing secret for future report delivery integrations.'
    )
    where not exists (
      select 1 from vault.decrypted_secrets
      where name = 'REPORT_SIGNING_SECRET'
    );
  end if;
end;
$$;
