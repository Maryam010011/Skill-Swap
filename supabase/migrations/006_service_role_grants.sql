-- 006_service_role_grants.sql
-- Ensure service_role has full privileges on public schema objects
-- (required for CLI admin/seed scripts using SUPABASE_SERVICE_ROLE_KEY).

grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
