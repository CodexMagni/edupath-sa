-- ============================================================
-- EduPath SA – Course Matching Engine Schema
-- Migration: Course Matching Engine v1
-- Description: AI course recommendations, history, and matching
-- ============================================================

-- ============================================================
-- RECOMMENDATION HISTORY TABLE
-- ============================================================
create table if not exists public.recommendation_history (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete cascade not null,
  profile_snapshot jsonb not null,
  recommendations jsonb not null,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

comment on table public.recommendation_history is 'AI course recommendations saved for each learner';

-- Index for user lookups
create index idx_recommendation_history_user on public.recommendation_history (user_id);

-- Index for date-based lookups
create index idx_recommendation_history_created on public.recommendation_history (created_at desc);

-- Enable Row Level Security
alter table public.recommendation_history enable row level security;

-- ============================================================
-- RLS POLICIES: RECOMMENDATION HISTORY
-- ============================================================

-- Users can view their own recommendations
create policy "Users can view own recommendations"
  on public.recommendation_history for select
  using (auth.uid() = user_id);

-- Users can insert their own recommendations
create policy "Users can insert own recommendations"
  on public.recommendation_history for insert
  with check (auth.uid() = user_id);

-- Users can update their own recommendations
create policy "Users can update own recommendations"
  on public.recommendation_history for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- COURSE MATCHES TABLE (for quick lookup of matched courses)
-- ============================================================
create table if not exists public.course_matches (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete cascade not null,
  recommendation_id uuid references public.recommendation_history(id) on delete cascade not null,
  course_id       uuid references public.courses(id) on delete cascade not null,
  match_category  text not null check (match_category in ('strong_match', 'potential_match', 'alternative_pathway', 'requirements_not_met')),
  match_score     integer not null check (match_score >= 0 and match_score <= 100),
  match_details   jsonb not null,
  created_at      timestamptz default now()
);

comment on table public.course_matches is 'Detailed course matching results for learner recommendations';

-- Composite index for user + recommendation lookups
create index idx_course_matches_user_recommendation on public.course_matches (user_id, recommendation_id);

-- Index for course lookups
create index idx_course_matches_course on public.course_matches (course_id);

-- Enable Row Level Security
alter table public.course_matches enable row level security;

-- ============================================================
-- RLS POLICIES: COURSE MATCHES
-- ============================================================

-- Users can view their own course matches
create policy "Users can view own course matches"
  on public.course_matches for select
  using (auth.uid() = user_id);

-- Users can insert their own course matches
create policy "Users can insert own course matches"
  on public.course_matches for insert
  with check (auth.uid() = user_id);

-- ============================================================
-- TRIGGERS: AUTO-UPDATE TIMESTAMP
-- ============================================================

-- Apply updated_at triggers for recommendation tables
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Create trigger for recommendation_history
drop trigger if exists handle_recommendation_history_updated_at on public.recommendation_history;
create trigger handle_recommendation_history_updated_at
  before update on public.recommendation_history
  for each row
  execute function public.handle_updated_at();

-- ============================================================
-- VERIFICATION QUERIES
-- ============================================================
-- After running this migration, verify the setup:
--
-- SELECT COUNT(*) FROM public.recommendation_history; -- Should be 0
-- SELECT COUNT(*) FROM public.course_matches; -- Should be 0
--
-- Test recommendation insert:
-- INSERT INTO public.recommendation_history (user_id, profile_snapshot, recommendations)
-- VALUES (gen_random_uuid(), '{}', '{}');
--
-- Test course match insert:
-- INSERT INTO public.course_matches (user_id, recommendation_id, course_id, match_category, match_score, match_details)
-- VALUES (gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 'strong_match', 85, '{}');
