-- 003_functions.sql
-- Security-definer RPC functions for credits, bookings, disputes, admin, and public stats.

-- 1. Daily credit top-up
create or replace function public.claim_daily_credit()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_banned boolean;
  v_last_refill date;
  v_today date := (now() at time zone 'utc')::date;
  v_daily_bonus int;
  v_daily_cap int;
  v_balance int;
  v_grant int;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select is_banned into v_is_banned
  from public.profiles
  where id = v_uid;

  if not found then
    raise exception 'Profile not found';
  end if;

  if v_is_banned then
    raise exception 'Your account is suspended';
  end if;

  -- Lock private row to prevent concurrent double-claims on the same day
  select last_refill_date into v_last_refill
  from public.profile_private
  where user_id = v_uid
  for update;

  if not found then
    insert into public.profile_private (user_id)
    values (v_uid)
    on conflict (user_id) do nothing;
    v_last_refill := null;
  end if;

  select coalesce((select value from public.app_settings where key = 'daily_bonus'), 1)
  into v_daily_bonus;

  select coalesce((select value from public.app_settings where key = 'daily_cap'), 3)
  into v_daily_cap;

  select coalesce(sum(amount), 0)::int into v_balance
  from public.credit_ledger
  where user_id = v_uid;

  if (v_last_refill is null or v_last_refill < v_today) and v_balance < v_daily_cap then
    v_grant := least(v_daily_bonus, v_daily_cap - v_balance);
    if v_grant > 0 then
      insert into public.credit_ledger (user_id, amount, type, note)
      values (v_uid, v_grant, 'daily_bonus', 'Daily credit top-up');

      update public.profile_private
      set last_refill_date = v_today
      where user_id = v_uid;

      v_balance := v_balance + v_grant;
    end if;
  end if;

  return v_balance;
end;
$$;

-- 2. Request a booking (holds learner credits in escrow)
create or replace function public.request_booking(
  p_offering_id uuid,
  p_scheduled_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_banned boolean;
  v_teacher_id uuid;
  v_offering_status text;
  v_session_cost int;
  v_balance int;
  v_booking_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_scheduled_at is null or p_scheduled_at <= now() then
    raise exception 'Scheduled time must be in the future';
  end if;

  -- Lock learner profile to serialize balance checks
  select is_banned into v_is_banned
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Profile not found';
  end if;

  if v_is_banned then
    raise exception 'Your account is suspended and cannot book sessions';
  end if;

  select teacher_id, status
  into v_teacher_id, v_offering_status
  from public.offerings
  where id = p_offering_id
  for share;

  if not found then
    raise exception 'Offering not found';
  end if;

  if v_offering_status <> 'active' then
    raise exception 'This offering is currently paused';
  end if;

  if v_teacher_id = v_uid then
    raise exception 'You cannot book your own offering';
  end if;

  select coalesce((select value from public.app_settings where key = 'session_cost'), 1)
  into v_session_cost;

  if v_session_cost <= 0 then
    raise exception 'Invalid session cost configuration';
  end if;

  select coalesce(sum(amount), 0)::int into v_balance
  from public.credit_ledger
  where user_id = v_uid;

  if v_balance < v_session_cost then
    raise exception 'Insufficient credits: you need % credit(s) to request this session', v_session_cost;
  end if;

  insert into public.bookings (offering_id, teacher_id, learner_id, status, scheduled_at, credits)
  values (p_offering_id, v_teacher_id, v_uid, 'requested', p_scheduled_at, v_session_cost)
  returning id into v_booking_id;

  insert into public.credit_ledger (user_id, amount, type, booking_id, note)
  values (v_uid, -v_session_cost, 'escrow_hold', v_booking_id, 'Credits held in escrow for booking request');

  return v_booking_id;
end;
$$;

-- 3. Teacher responds to a requested booking
create or replace function public.respond_booking(
  p_booking_id uuid,
  p_accept boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  if v_booking.teacher_id <> v_uid then
    raise exception 'Only the teacher can respond to this booking';
  end if;

  if v_booking.status <> 'requested' then
    raise exception 'This booking has already been responded to (status: %)', v_booking.status;
  end if;

  if p_accept then
    update public.bookings
    set status = 'accepted',
        meeting_room = 'skillswap-' || gen_random_uuid()::text
    where id = p_booking_id;
  else
    update public.bookings
    set status = 'declined'
    where id = p_booking_id;

    if not exists (
      select 1 from public.credit_ledger
      where booking_id = p_booking_id and type in ('refund', 'escrow_release')
    ) then
      insert into public.credit_ledger (user_id, amount, type, booking_id, note)
      values (v_booking.learner_id, v_booking.credits, 'refund', p_booking_id, 'Refund for declined booking');
    end if;
  end if;
end;
$$;

-- 4. Cancel a requested or accepted booking (refunds learner)
create or replace function public.cancel_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  if v_booking.teacher_id <> v_uid and v_booking.learner_id <> v_uid then
    raise exception 'Only booking participants can cancel this booking';
  end if;

  if v_booking.status not in ('requested', 'accepted') then
    raise exception 'Cannot cancel a booking with status: %', v_booking.status;
  end if;

  update public.bookings
  set status = 'cancelled'
  where id = p_booking_id;

  if not exists (
    select 1 from public.credit_ledger
    where booking_id = p_booking_id and type in ('refund', 'escrow_release')
  ) then
    insert into public.credit_ledger (user_id, amount, type, booking_id, note)
    values (v_booking.learner_id, v_booking.credits, 'refund', p_booking_id, 'Refund for cancelled booking');
  end if;
end;
$$;

-- 5. Confirm completion (both participants must confirm to release credit to teacher)
create or replace function public.confirm_completion(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_teacher_ok boolean;
  v_learner_ok boolean;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  if v_booking.teacher_id <> v_uid and v_booking.learner_id <> v_uid then
    raise exception 'Only booking participants can confirm completion';
  end if;

  if v_booking.status = 'completed' then
    -- Idempotent: already completed
    return;
  end if;

  if v_booking.status <> 'accepted' then
    raise exception 'Only accepted bookings can be marked as completed (status: %)', v_booking.status;
  end if;

  v_teacher_ok := v_booking.teacher_confirmed or (v_uid = v_booking.teacher_id);
  v_learner_ok := v_booking.learner_confirmed or (v_uid = v_booking.learner_id);

  if v_teacher_ok and v_learner_ok then
    update public.bookings
    set teacher_confirmed = true,
        learner_confirmed = true,
        status = 'completed',
        completed_at = now()
    where id = p_booking_id;

    if not exists (
      select 1 from public.credit_ledger
      where booking_id = p_booking_id and type in ('escrow_release', 'refund')
    ) then
      insert into public.credit_ledger (user_id, amount, type, booking_id, note)
      values (v_booking.teacher_id, v_booking.credits, 'escrow_release', p_booking_id, 'Payment released after both participants confirmed completion');
    end if;
  else
    update public.bookings
    set teacher_confirmed = v_teacher_ok,
        learner_confirmed = v_learner_ok
    where id = p_booking_id;
  end if;
end;
$$;

-- 6. Report a problem on a booking (marks as disputed)
create or replace function public.report_problem(
  p_booking_id uuid,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Please provide a brief reason when reporting a problem';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  if v_booking.teacher_id <> v_uid and v_booking.learner_id <> v_uid then
    raise exception 'Only booking participants can report a problem';
  end if;

  if v_booking.status = 'disputed' then
    return;
  end if;

  if v_booking.status not in ('requested', 'accepted') then
    raise exception 'Cannot report a problem for a booking with status: %', v_booking.status;
  end if;

  update public.bookings
  set status = 'disputed'
  where id = p_booking_id;
end;
$$;

-- 7. Admin: adjust a user's credits
create or replace function public.admin_adjust_credits(
  p_user_id uuid,
  p_amount int,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  if p_amount is null or p_amount = 0 then
    raise exception 'Adjustment amount must be a non-zero integer';
  end if;

  if length(trim(coalesce(p_note, ''))) = 0 then
    raise exception 'A note is required for credit adjustments';
  end if;

  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'User not found';
  end if;

  insert into public.credit_ledger (user_id, amount, type, note)
  values (p_user_id, p_amount, 'admin_adjust', trim(p_note));
end;
$$;

-- 8. Admin: ban or unban a user
create or replace function public.admin_set_ban(
  p_user_id uuid,
  p_banned boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'Admin cannot ban themselves';
  end if;

  update public.profiles
  set is_banned = p_banned
  where id = p_user_id;

  if not found then
    raise exception 'User not found';
  end if;
end;
$$;

-- 9. Admin: resolve dispute by refunding the learner (idempotent)
create or replace function public.admin_resolve_dispute_refund(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  if v_booking.status = 'cancelled' then
    return;
  end if;

  if v_booking.status <> 'disputed' then
    raise exception 'Only disputed bookings can be resolved (status: %)', v_booking.status;
  end if;

  update public.bookings
  set status = 'cancelled'
  where id = p_booking_id;

  if not exists (
    select 1 from public.credit_ledger
    where booking_id = p_booking_id and type in ('refund', 'escrow_release')
  ) then
    insert into public.credit_ledger (user_id, amount, type, booking_id, note)
    values (v_booking.learner_id, v_booking.credits, 'refund', p_booking_id, 'Admin dispute resolution: refunded learner');
  end if;
end;
$$;

-- 10. Admin: resolve dispute by releasing credit to the teacher (idempotent)
create or replace function public.admin_resolve_dispute_release(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  if v_booking.status = 'completed' then
    return;
  end if;

  if v_booking.status <> 'disputed' then
    raise exception 'Only disputed bookings can be resolved (status: %)', v_booking.status;
  end if;

  update public.bookings
  set status = 'completed',
      completed_at = now()
  where id = p_booking_id;

  if not exists (
    select 1 from public.credit_ledger
    where booking_id = p_booking_id and type in ('escrow_release', 'refund')
  ) then
    insert into public.credit_ledger (user_id, amount, type, booking_id, note)
    values (v_booking.teacher_id, v_booking.credits, 'escrow_release', p_booking_id, 'Admin dispute resolution: released credit to teacher');
  end if;
end;
$$;

-- 11. Public impact statistics for landing page (anonymous executable)
create or replace function public.public_stats()
returns table (
  members_count int,
  completed_sessions_count int,
  skills_count int
)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*)::int from public.profiles where is_banned = false and role = 'user') as members_count,
    (select count(*)::int from public.bookings where status = 'completed') as completed_sessions_count,
    (select count(*)::int from public.skills) as skills_count;
$$;

grant execute on function public.public_stats() to anon, authenticated;
grant execute on function public.get_balance(uuid) to authenticated;
grant execute on function public.claim_daily_credit() to authenticated;
grant execute on function public.request_booking(uuid, timestamptz) to authenticated;
grant execute on function public.respond_booking(uuid, boolean) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
grant execute on function public.confirm_completion(uuid) to authenticated;
grant execute on function public.report_problem(uuid, text) to authenticated;
grant execute on function public.admin_adjust_credits(uuid, int, text) to authenticated;
grant execute on function public.admin_set_ban(uuid, boolean) to authenticated;
grant execute on function public.admin_resolve_dispute_refund(uuid) to authenticated;
grant execute on function public.admin_resolve_dispute_release(uuid) to authenticated;
