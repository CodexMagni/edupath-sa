-- ============================================================
-- EduPath SA – Saved Courses Table
-- Migration: Saved Courses v1
-- Description: Learner bookmarks for courses
-- ============================================================

-- ============================================================
-- SAVED COURSES TABLE
-- ============================================================
create table if not exists public.saved_courses (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete cascade not null,
  course_id       uuid references public.courses(id) on delete cascade not null,
  notes           text,
  created_at      timestamptz default now(),
  unique(user_id, course_id)
);

-- The table may already exist from 20261104124510_learner_catalogue.sql without notes.
alter table public.saved_courses add column if not exists notes text;

comment on table public.saved_courses is 'Learner bookmarks for courses';

-- Index for user lookups
create index if not exists idx_saved_courses_user on public.saved_courses (user_id);

-- Index for course lookups
create index if not exists idx_saved_courses_course on public.saved_courses (course_id);

-- Enable Row Level Security
alter table public.saved_courses enable row level security;

-- ============================================================
-- RLS POLICIES: SAVED COURSES
-- ============================================================

-- Users can manage their own saved courses
drop policy if exists "Users can manage own saved courses" on public.saved_courses;
create policy "Users can manage own saved courses"
  on public.saved_courses for all
  using (auth.uid() = user_id);

-- ============================================================
-- VERIFICATION QUERIES
-- ============================================================
-- After running this migration, verify the setup:
--
-- SELECT COUNT(*) FROM public.saved_courses; -- Should be 0
--
-- Test insert:
-- INSERT INTO public.saved_courses (user_id, course_id)
-- VALUES (gen_random_uuid(), gen_random_uuid());
