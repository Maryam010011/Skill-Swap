-- 008_booking_meeting_url.sql
-- Adds nullable meeting_url on bookings so the teacher can optionally paste
-- a Google Meet, Zoom, or Jitsi link as a fallback for the session room.

alter table public.bookings
  add column if not exists meeting_url text null;

alter table public.bookings
  drop constraint if exists bookings_meeting_url_valid;

alter table public.bookings
  add constraint bookings_meeting_url_valid
  check (
    meeting_url is null
    or meeting_url ~ '^https://(meet\.google\.com|([a-z0-9-]+\.)?zoom\.us|meet\.jit\.si)(/|$)'
  );

-- Allow authenticated teachers to update ONLY meeting_url on their own accepted bookings
grant update (meeting_url) on public.bookings to authenticated;

drop policy if exists "bookings_update_meeting_url_teacher" on public.bookings;
create policy "bookings_update_meeting_url_teacher"
  on public.bookings for update
  to authenticated
  using (auth.uid() = teacher_id and status = 'accepted')
  with check (auth.uid() = teacher_id and status = 'accepted');
