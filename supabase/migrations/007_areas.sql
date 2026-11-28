-- 007_areas.sql
-- Islamabad & Rawalpindi areas lookup table, RLS, grants, profile link, and seed data.

create table if not exists public.areas (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  zone text not null
);

alter table public.areas enable row level security;

create policy "areas_select_all"
  on public.areas for select
  using (true);

create policy "areas_admin_write"
  on public.areas for all
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.areas to anon, authenticated;
grant all privileges on public.areas to service_role;

alter table public.profiles
  add column if not exists area_id uuid references public.areas(id) on delete set null;

create index if not exists idx_profiles_area_id on public.profiles(area_id);

insert into public.areas (name, zone) values
  -- Sectors (26)
  ('D-12', 'Sectors'),
  ('E-7', 'Sectors'),
  ('E-11', 'Sectors'),
  ('F-6', 'Sectors'),
  ('F-7', 'Sectors'),
  ('F-8', 'Sectors'),
  ('F-10', 'Sectors'),
  ('F-11', 'Sectors'),
  ('G-6', 'Sectors'),
  ('G-7', 'Sectors'),
  ('G-8', 'Sectors'),
  ('G-9', 'Sectors'),
  ('G-10', 'Sectors'),
  ('G-11', 'Sectors'),
  ('G-13', 'Sectors'),
  ('G-14', 'Sectors'),
  ('H-8', 'Sectors'),
  ('H-9', 'Sectors'),
  ('H-11', 'Sectors'),
  ('H-12', 'Sectors'),
  ('H-13', 'Sectors'),
  ('I-8', 'Sectors'),
  ('I-9', 'Sectors'),
  ('I-10', 'Sectors'),
  ('I-11', 'Sectors'),
  ('I-14', 'Sectors'),
  -- Housing Societies (9)
  ('Bahria Town', 'Housing Societies'),
  ('DHA', 'Housing Societies'),
  ('Ghauri Town', 'Housing Societies'),
  ('Gulberg Greens', 'Housing Societies'),
  ('Jinnah Garden', 'Housing Societies'),
  ('Margalla Town', 'Housing Societies'),
  ('Naval Anchorage', 'Housing Societies'),
  ('PWD', 'Housing Societies'),
  ('Soan Garden', 'Housing Societies'),
  -- Rural and Peripheral (10)
  ('Alipur Farash', 'Rural and Peripheral'),
  ('Bhara Kahu', 'Rural and Peripheral'),
  ('Chak Shahzad', 'Rural and Peripheral'),
  ('Golra Sharif', 'Rural and Peripheral'),
  ('Humak', 'Rural and Peripheral'),
  ('Koral', 'Rural and Peripheral'),
  ('Park Road', 'Rural and Peripheral'),
  ('Shah Allah Ditta', 'Rural and Peripheral'),
  ('Tarlai', 'Rural and Peripheral'),
  ('Tarnol', 'Rural and Peripheral'),
  -- Rawalpindi & Other (4)
  ('Rawalpindi (Saddar)', 'Rawalpindi & Other'),
  ('Rawalpindi (Satellite Town)', 'Rawalpindi & Other'),
  ('Rawalpindi (Chaklala)', 'Rawalpindi & Other'),
  ('Other', 'Rawalpindi & Other')
on conflict (name) do nothing;
