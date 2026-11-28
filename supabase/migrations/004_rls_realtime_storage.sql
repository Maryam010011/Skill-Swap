-- 004_rls_realtime_storage.sql
-- Row Level Security policies, Realtime publication, and Storage buckets/policies.

-- Enable RLS on every table
alter table public.app_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.skills enable row level security;
alter table public.user_skills enable row level security;
alter table public.offerings enable row level security;
alter table public.bookings enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.messages enable row level security;
alter table public.booking_files enable row level security;
alter table public.reviews enable row level security;

-- app_settings
create policy "app_settings_select_all"
  on public.app_settings for select
  using (true);

create policy "app_settings_admin_all"
  on public.app_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- profiles
create policy "profiles_select_public_or_self_or_admin"
  on public.profiles for select
  using (is_banned = false or id = auth.uid() or public.is_admin());

create policy "profiles_update_self_or_admin"
  on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy "profiles_admin_insert_delete"
  on public.profiles for insert
  with check (public.is_admin());

create policy "profiles_admin_delete"
  on public.profiles for delete
  using (public.is_admin());

-- profile_private
create policy "profile_private_select_owner_or_admin"
  on public.profile_private for select
  using (user_id = auth.uid() or public.is_admin());

create policy "profile_private_update_owner_or_admin"
  on public.profile_private for update
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- skills
create policy "skills_select_all"
  on public.skills for select
  using (true);

create policy "skills_admin_write"
  on public.skills for all
  using (public.is_admin())
  with check (public.is_admin());

-- user_skills
create policy "user_skills_select_all"
  on public.user_skills for select
  using (true);

create policy "user_skills_manage_own_or_admin"
  on public.user_skills for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- offerings
create policy "offerings_select_all"
  on public.offerings for select
  using (true);

create policy "offerings_manage_own_or_admin"
  on public.offerings for all
  using (teacher_id = auth.uid() or public.is_admin())
  with check (teacher_id = auth.uid() or public.is_admin());

-- bookings (read only for participants and admin; all writes via RPC functions)
create policy "bookings_select_participant_or_admin"
  on public.bookings for select
  using (teacher_id = auth.uid() or learner_id = auth.uid() or public.is_admin());

-- credit_ledger (read only for owner and admin; no client writes)
create policy "credit_ledger_select_owner_or_admin"
  on public.credit_ledger for select
  using (user_id = auth.uid() or public.is_admin());

-- messages
create policy "messages_select_participant_or_admin"
  on public.messages for select
  using (
    public.is_admin()
    or exists (
      select 1
      from public.bookings b
      where b.id = messages.booking_id
        and (b.teacher_id = auth.uid() or b.learner_id = auth.uid())
        and b.status in ('accepted', 'completed')
    )
  );

create policy "messages_insert_participant_accepted"
  on public.messages for insert
  with check (
    sender_id = auth.uid()
    and exists (
      select 1
      from public.bookings b
      where b.id = messages.booking_id
        and (b.teacher_id = auth.uid() or b.learner_id = auth.uid())
        and b.status = 'accepted'
    )
  );

-- booking_files
create policy "booking_files_select_participant_or_admin"
  on public.booking_files for select
  using (
    public.is_admin()
    or exists (
      select 1
      from public.bookings b
      where b.id = booking_files.booking_id
        and (b.teacher_id = auth.uid() or b.learner_id = auth.uid())
        and b.status in ('accepted', 'completed')
    )
  );

create policy "booking_files_insert_participant_accepted"
  on public.booking_files for insert
  with check (
    uploader_id = auth.uid()
    and exists (
      select 1
      from public.bookings b
      where b.id = booking_files.booking_id
        and (b.teacher_id = auth.uid() or b.learner_id = auth.uid())
        and b.status = 'accepted'
    )
  );

-- reviews
create policy "reviews_select_all"
  on public.reviews for select
  using (true);

create policy "reviews_insert_completed_participant"
  on public.reviews for insert
  with check (
    reviewer_id = auth.uid()
    and exists (
      select 1
      from public.bookings b
      where b.id = reviews.booking_id
        and b.status = 'completed'
        and (
          (b.teacher_id = auth.uid() and reviews.reviewee_id = b.learner_id)
          or (b.learner_id = auth.uid() and reviews.reviewee_id = b.teacher_id)
        )
    )
  );

-- Enable Realtime on messages and bookings
alter publication supabase_realtime add table public.messages, public.bookings;

-- Storage buckets
insert into storage.buckets (id, name, public, file_size_limit)
values ('session-files', 'session-files', false, 52428800)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Storage policies for session-files (first path segment is booking_id)
create policy "session_files_select_participant_or_admin"
  on storage.objects for select
  using (
    bucket_id = 'session-files'
    and (
      public.is_admin()
      or exists (
        select 1
        from public.bookings b
        where b.id::text = (storage.foldername(name))[1]
          and (b.teacher_id = auth.uid() or b.learner_id = auth.uid())
          and b.status in ('accepted', 'completed')
      )
    )
  );

create policy "session_files_insert_participant_accepted"
  on storage.objects for insert
  with check (
    bucket_id = 'session-files'
    and exists (
      select 1
      from public.bookings b
      where b.id::text = (storage.foldername(name))[1]
        and (b.teacher_id = auth.uid() or b.learner_id = auth.uid())
        and b.status = 'accepted'
    )
  );

create policy "session_files_delete_owner_or_admin"
  on storage.objects for delete
  using (
    bucket_id = 'session-files'
    and (owner = auth.uid() or public.is_admin())
  );

-- Storage policies for avatars (public read; write only inside own user id folder)
create policy "avatars_select_public"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "avatars_insert_own_folder"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_update_own_folder"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_delete_own_folder"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
