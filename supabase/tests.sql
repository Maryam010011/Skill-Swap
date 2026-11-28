-- supabase/tests.sql
-- Run in the Supabase SQL Editor AFTER migrations 001 through 004.
-- Wrapped in BEGIN ... ROLLBACK so test users and rows are cleaned up automatically.

begin;

do $$
declare
  v_user_a uuid := gen_random_uuid();
  v_user_b uuid := gen_random_uuid();
  v_skill_id uuid;
  v_offering_id uuid;
  v_booking_id uuid;
  v_count int;
  v_bal_a int;
  v_bal_b int;
  v_failed boolean;
begin
  -- Seed two test users in auth.users (triggers create profiles, profile_private, and welcome_bonus)
  insert into auth.users (id, email, aud, role, raw_user_meta_data)
  values
    (v_user_a, 'test_teacher_' || substr(v_user_a::text, 1, 8) || '@example.com', 'authenticated', 'authenticated', '{"full_name":"Test Teacher"}'),
    (v_user_b, 'test_learner_' || substr(v_user_b::text, 1, 8) || '@example.com', 'authenticated', 'authenticated', '{"full_name":"Test Learner"}');

  select id into v_skill_id from public.skills limit 1;

  insert into public.offerings (teacher_id, skill_id, title, description, duration_minutes)
  values (v_user_a, v_skill_id, 'Test Session', 'Testing escrow flow', 60)
  returning id into v_offering_id;

  -- Switch to authenticated role as User B
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text, true);

  -- (1) User B cannot read User A's credit_ledger
  select count(*) into v_count
  from public.credit_ledger
  where user_id = v_user_a;

  if v_count <> 0 then
    raise exception 'FAIL (1): User B could read User A''s credit_ledger (count=%)', v_count;
  end if;
  raise notice 'PASS (1): User cannot read another user''s ledger';

  -- (2) User B cannot insert into credit_ledger directly
  v_failed := false;
  begin
    insert into public.credit_ledger (user_id, amount, type, note)
    values (v_user_b, 100, 'admin_adjust', 'Cheat');
  exception
    when insufficient_privilege then
      v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL (2): User B was able to insert into credit_ledger';
  end if;
  raise notice 'PASS (2): User cannot insert into credit_ledger';

  -- (3) User B cannot make themselves admin
  v_failed := false;
  begin
    update public.profiles
    set role = 'admin'
    where id = v_user_b;
  exception
    when others then
      v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL (3): User B was able to change their role to admin';
  end if;
  raise notice 'PASS (3): User cannot make themselves admin';

  -- (4) Booking with insufficient balance fails
  -- Temporarily drain User B's balance as postgres, then switch back to User B
  perform set_config('role', 'postgres', true);
  insert into public.credit_ledger (user_id, amount, type, note)
  values (v_user_b, -public.get_balance(v_user_b), 'admin_adjust', 'Drain for test');

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text, true);

  v_failed := false;
  begin
    perform public.request_booking(v_offering_id, now() + interval '2 days');
  exception
    when others then
      v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL (4): Booking with insufficient balance should have failed';
  end if;
  raise notice 'PASS (4): Booking with insufficient balance fails';

  -- (5) Full flow: request -> accept -> teacher confirm -> learner confirm moves 1 credit
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
  insert into public.credit_ledger (user_id, amount, type, note)
  values (v_user_b, 2, 'admin_adjust', 'Top up for flow test');

  v_bal_a := public.get_balance(v_user_a);
  v_bal_b := public.get_balance(v_user_b);

  -- Learner requests booking
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text, true);
  v_booking_id := public.request_booking(v_offering_id, now() + interval '2 days');

  if public.get_balance(v_user_b) <> v_bal_b - 1 then
    raise exception 'FAIL (5a): Learner balance did not drop by 1 on request';
  end if;

  -- Teacher accepts and confirms
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text, true);
  perform public.respond_booking(v_booking_id, true);
  perform public.confirm_completion(v_booking_id);

  if public.get_balance(v_user_a) <> v_bal_a then
    raise exception 'FAIL (5b): Teacher balance changed before learner confirmed';
  end if;

  -- Learner confirms -> credit released to teacher
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text, true);
  perform public.confirm_completion(v_booking_id);

  if public.get_balance(v_user_b) <> v_bal_b - 1 then
    raise exception 'FAIL (5d): Learner final balance unexpected';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text, true);
  if public.get_balance(v_user_a) <> v_bal_a + 1 then
    raise exception 'FAIL (5c): Teacher did not receive +1 credit after both confirmed';
  end if;

  raise notice 'PASS (5): Full booking flow moved exactly 1 credit to teacher';
end $$;

rollback;
