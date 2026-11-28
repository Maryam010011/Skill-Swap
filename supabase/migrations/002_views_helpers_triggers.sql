-- 002_views_helpers_triggers.sql
-- Views, helper functions, and auth/profile triggers.

-- 1. Check if the calling user is the admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- 2. Compute a user's credit balance from the ledger (never stored as a column)
create or replace function public.get_balance(p_user_id uuid)
returns int
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_balance int;
begin
  if auth.uid() is not null and p_user_id <> auth.uid() and not public.is_admin() then
    raise exception 'Not authorized to view another user''s balance';
  end if;

  select coalesce(sum(amount), 0)::int
  into v_balance
  from public.credit_ledger
  where user_id = p_user_id;

  return v_balance;
end;
$$;

-- 3. Public rating summary view
create or replace view public.v_profile_rating as
select
  reviewee_id,
  round(avg(rating)::numeric, 2) as average_rating,
  count(*)::int as review_count
from public.reviews
group by reviewee_id;

grant select on public.v_profile_rating to anon, authenticated;

-- 4. Handle new auth.users signup: create profile, private row, and welcome bonus
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefix text;
  v_username text;
  v_welcome_bonus int;
  v_full_name text;
begin
  v_prefix := lower(regexp_replace(split_part(coalesce(new.email, 'user'), '@', 1), '[^a-z0-9_]', '', 'g'));
  if length(v_prefix) = 0 then
    v_prefix := 'user';
  end if;
  v_prefix := left(v_prefix, 20);

  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');

  loop
    v_username := v_prefix || '_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
    begin
      insert into public.profiles (id, username, full_name, role)
      values (new.id, v_username, v_full_name, 'user');
      exit;
    exception
      when unique_violation then
        -- Retry with a new random suffix if username collided
    end;
  end loop;

  insert into public.profile_private (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  select coalesce((select value from public.app_settings where key = 'welcome_bonus'), 2)
  into v_welcome_bonus;

  if v_welcome_bonus > 0 then
    insert into public.credit_ledger (user_id, amount, type, note)
    values (new.id, v_welcome_bonus, 'welcome_bonus', 'Welcome bonus on signup');
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5. Prevent non-admins from changing role, is_banned, or is_demo on profiles
create or replace function public.prevent_privileged_profile_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     or new.is_banned is distinct from old.is_banned
     or new.is_demo is distinct from old.is_demo then
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Only an admin can modify role, ban status, or demo status';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prevent_privileged_profile_updates on public.profiles;
create trigger trg_prevent_privileged_profile_updates
  before update on public.profiles
  for each row execute function public.prevent_privileged_profile_updates();
