-- ============================================================
-- EduPath SA – Learner Course Catalogue Schema
-- Migration: Learner Catalogue v1
-- Description: Saved courses and application intents
-- ============================================================

-- ============================================================
-- SAVED COURSES TABLE
-- ============================================================
create table if not exists public.saved_courses (
  id          uuid default gen_random_uuid() primary key,
  user_id     uuid references public.profiles(id) on delete cascade not null,
  course_id   uuid references public.courses(id) on delete cascade not null,
  created_at  timestamptz default now(),
  unique(user_id, course_id)
);

comment on table public.saved_courses is 'Learner bookmarks for courses of interest';

-- Index for user lookups
create index idx_saved_courses_user on public.saved_courses (user_id);

-- Index for course lookups
create index idx_saved_courses_course on public.saved_courses (course_id);

-- Enable Row Level Security
alter table public.saved_courses enable row level security;

-- ============================================================
-- RLS POLICIES: SAVED COURSES
-- ============================================================

-- Users can manage their own saved courses
create policy "Users can manage own saved courses"
  on public.saved_courses for all
  using (auth.uid() = user_id);

-- ============================================================
-- APPLICATION INTENTS TABLE
-- ============================================================
create table if not exists public.application_intents (
  id          uuid default gen_random_uuid() primary key,
  user_id     uuid references public.profiles(id) on delete cascade not null,
  course_id   uuid references public.courses(id) on delete cascade not null,
  intent_date timestamptz default now(),
  unique(user_id, course_id)
);

comment on table public.application_intents is 'Learner expression of intent to apply to courses';

-- Index for user lookups
create index idx_application_intents_user on public.application_intents (user_id);

-- Index for course lookups
create index idx_application_intents_course on public.application_intents (course_id);

-- Enable Row Level Security
alter table public.application_intents enable row level security;

-- ============================================================
-- RLS POLICIES: APPLICATION INTENTS
-- ============================================================

-- Users can manage their own application intents
create policy "Users can manage own application intents"
  on public.application_intents for all
  using (auth.uid() = user_id);

-- ============================================================
-- TRIGGERS: AUTO-UPDATE TIMESTAMP
-- ============================================================

-- Apply updated_at triggers for learner tables
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ============================================================
-- VERIFICATION QUERIES
-- ============================================================
-- After running this migration, verify the setup:
--
-- SELECT COUNT(*) FROM public.saved_courses; -- Should be 0
-- SELECT COUNT(*) FROM public.application_intents; -- Should be 0
--
-- Test saved courses:
-- SELECT public.log_activity('test_saved_course');
--
-- Test application intent:
-- SELECT public.log_activity('test_application_intent');
