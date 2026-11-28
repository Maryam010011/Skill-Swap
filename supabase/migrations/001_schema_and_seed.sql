-- 001_schema_and_seed.sql
-- Core schema, indexes, and initial reference seed data for SkillSwap.

create extension if not exists pgcrypto;

-- 1. Application settings (single source of truth for all credit rules)
create table public.app_settings (
  key text primary key,
  value int not null,
  description text
);

insert into public.app_settings (key, value, description) values
  ('welcome_bonus', 2, 'Credits granted to a new user upon signup'),
  ('daily_bonus', 1, 'Credits granted on first daily visit when below daily_cap'),
  ('daily_cap', 3, 'Maximum balance up to which daily_bonus can top up'),
  ('session_cost', 1, 'Default credit cost for a skill-sharing session')
on conflict (key) do nothing;

-- 2. Public user profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text,
  bio text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  is_banned boolean not null default false,
  is_demo boolean not null default false,
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Private user data (only owner and admin)
create table public.profile_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  phone text,
  contact_note text,
  last_refill_date date
);

-- 4. Skills catalogue
create table public.skills (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  category text not null
);

insert into public.skills (name, category) values
  -- Programming
  ('Python', 'Programming'),
  ('JavaScript & TypeScript', 'Programming'),
  ('Web Development (HTML/CSS)', 'Programming'),
  ('React & Next.js', 'Programming'),
  ('SQL & Databases', 'Programming'),
  -- Design and Art
  ('UI/UX Design', 'Design and Art'),
  ('Digital Illustration', 'Design and Art'),
  ('Watercolor Painting', 'Design and Art'),
  ('Pencil Sketching', 'Design and Art'),
  ('Graphic Design', 'Design and Art'),
  -- Languages
  ('Conversational English', 'Languages'),
  ('Spanish', 'Languages'),
  ('French', 'Languages'),
  ('Arabic', 'Languages'),
  ('Sign Language Basics', 'Languages'),
  -- Music
  ('Acoustic Guitar', 'Music'),
  ('Piano & Keyboard', 'Music'),
  ('Music Theory', 'Music'),
  ('Vocal Coaching', 'Music'),
  ('Audio Production', 'Music'),
  -- Crafts
  ('Crochet', 'Crafts'),
  ('Knitting', 'Crafts'),
  ('Origami', 'Crafts'),
  ('Calligraphy', 'Crafts'),
  ('Embroidery', 'Crafts'),
  -- Business
  ('Public Speaking', 'Business'),
  ('Resume & Interview Prep', 'Business'),
  ('Project Management', 'Business'),
  ('Personal Finance Basics', 'Business'),
  ('Social Media Strategy', 'Business'),
  -- Academics
  ('High School Math', 'Academics'),
  ('Physics Fundamentals', 'Academics'),
  ('Essay Writing', 'Academics'),
  ('Statistics & Data Literacy', 'Academics'),
  ('Biology Study Skills', 'Academics'),
  -- Life Skills
  ('Time Management', 'Life Skills'),
  ('Home Cooking Basics', 'Life Skills'),
  ('Mindfulness & Study Focus', 'Life Skills'),
  ('First Aid Awareness', 'Life Skills'),
  ('Photography Basics', 'Life Skills')
on conflict (name) do nothing;

-- 5. User skills (teach / learn)
create table public.user_skills (
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  kind text not null check (kind in ('teach', 'learn')),
  level text check (level in ('Beginner', 'Intermediate', 'Advanced')),
  primary key (user_id, skill_id, kind)
);

-- 6. Skill offerings posted by teachers
create table public.offerings (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete restrict,
  title text not null,
  description text,
  duration_minutes int not null default 60 check (duration_minutes in (30, 60, 90)),
  status text not null default 'active' check (status in ('active', 'paused')),
  created_at timestamptz not null default now()
);

-- 7. Bookings with escrow state
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  offering_id uuid not null references public.offerings(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  learner_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'requested' check (status in ('requested', 'accepted', 'declined', 'cancelled', 'completed', 'disputed')),
  scheduled_at timestamptz not null,
  meeting_room text,
  credits int not null check (credits > 0),
  teacher_confirmed boolean not null default false,
  learner_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  check (learner_id <> teacher_id)
);

-- 8. Immutable credit ledger (balance = sum of amount per user)
create table public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount int not null,
  type text not null check (type in ('welcome_bonus', 'daily_bonus', 'escrow_hold', 'escrow_release', 'refund', 'admin_adjust')),
  booking_id uuid references public.bookings(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

-- 9. Session chat messages
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- 10. Session shared files metadata
create table public.booking_files (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  uploader_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  mime_type text not null,
  created_at timestamptz not null default now()
);

-- 11. Session reviews (one per participant per completed booking)
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (booking_id, reviewer_id),
  check (reviewer_id <> reviewee_id)
);

-- Indexes on foreign keys, booking status, and message ordering
create index idx_user_skills_user_id on public.user_skills(user_id);
create index idx_user_skills_skill_id on public.user_skills(skill_id);

create index idx_offerings_teacher_id on public.offerings(teacher_id);
create index idx_offerings_skill_id on public.offerings(skill_id);
create index idx_offerings_status on public.offerings(status);

create index idx_bookings_offering_id on public.bookings(offering_id);
create index idx_bookings_teacher_id on public.bookings(teacher_id);
create index idx_bookings_learner_id on public.bookings(learner_id);
create index idx_bookings_status on public.bookings(status);

create index idx_credit_ledger_user_id on public.credit_ledger(user_id);
create index idx_credit_ledger_booking_id on public.credit_ledger(booking_id);

create index idx_messages_booking_created on public.messages(booking_id, created_at);
create index idx_messages_sender_id on public.messages(sender_id);

create index idx_booking_files_booking_id on public.booking_files(booking_id);
create index idx_booking_files_uploader_id on public.booking_files(uploader_id);

create index idx_reviews_booking_id on public.reviews(booking_id);
create index idx_reviews_reviewer_id on public.reviews(reviewer_id);
create index idx_reviews_reviewee_id on public.reviews(reviewee_id);
