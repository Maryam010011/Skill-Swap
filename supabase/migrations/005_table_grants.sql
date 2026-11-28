-- 005_table_grants.sql
-- Explicit table-level privileges for anon and authenticated roles.
-- RLS policies enforce row-level access on top of these grants.

grant usage on schema public to anon, authenticated;

-- Publicly readable tables
grant select on public.app_settings to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant select on public.skills to anon, authenticated;
grant select on public.user_skills to anon, authenticated;
grant select on public.offerings to anon, authenticated;
grant select on public.reviews to anon, authenticated;

-- Authenticated user writes (enforced by RLS)
grant insert, update, delete on public.profiles to authenticated;
grant insert, update, delete on public.user_skills to authenticated;
grant insert, update, delete on public.offerings to authenticated;

grant select, update on public.profile_private to authenticated;

-- Read-only from client (writes only via security-definer RPCs)
grant select on public.bookings to authenticated;
grant select on public.credit_ledger to authenticated;

-- Session room & reviews
grant select, insert on public.messages to authenticated;
grant select, insert on public.booking_files to authenticated;
grant insert on public.reviews to authenticated;
