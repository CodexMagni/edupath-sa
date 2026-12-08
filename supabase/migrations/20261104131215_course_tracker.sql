-- ============================================================
-- EduPath SA – Course Tracker Schema
-- Migration: Course Tracker v1
-- Description: Saved courses, comparison, and application tracking
-- ============================================================

-- ============================================================
-- APPLICATION STATUSES
-- ============================================================
-- Postgres has no "create type if not exists", so skip the type when it already exists.
do $$ begin
  create type public.application_status as enum (
    'interested', 'preparing_documents', 'ready_to_apply', 'application_submitted',
    'under_review', 'additional_information_required', 'provisionally_accepted',
    'accepted', 'rejected', 'withdrawn'
  );
exception when duplicate_object then null;
end $$;

-- ============================================================
-- APPLICATIONS TABLE
-- ============================================================
create table if not exists public.applications (
  id                     uuid default gen_random_uuid() primary key,
  user_id                uuid references public.profiles(id) on delete cascade not null,
  course_id              uuid references public.courses(id) on delete cascade not null,
  institution_id         uuid references public.institutions(id) on delete cascade not null,
  application_year       integer not null,
  application_url        text,
  application_deadline   date,
  application_reference  text,
  status                 application_status default 'interested',
  notes                  text,
  documents_uploaded     jsonb,
  first_deadline_reminder_sent boolean default false,
  second_deadline_reminder_sent boolean default false,
  created_at             timestamptz default now(),
  updated_at             timestamptz default now()
);

comment on table public.applications is 'Learner application records for courses';

-- Index for user lookups
create index idx_applications_user on public.applications (user_id);

-- Index for course lookups
create index idx_applications_course on public.applications (course_id);

-- Index for status lookups
create index idx_applications_status on public.applications (status);

-- Index for deadline lookups
create index idx_applications_deadline on public.applications (application_deadline);

-- Enable Row Level Security
alter table public.applications enable row level security;

-- ============================================================
-- RLS POLICIES: APPLICATIONS
-- ============================================================

-- Users can view their own applications
create policy "Users can view own applications"
  on public.applications for select
  using (auth.uid() = user_id);

-- Users can insert their own applications
create policy "Users can insert own applications"
  on public.applications for insert
  with check (auth.uid() = user_id);

-- Users can update their own applications
create policy "Users can update own applications"
  on public.applications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- APPLICATION ACTIVITY LOG TABLE
-- ============================================================
create table if not exists public.application_activity_log (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete cascade not null,
  application_id  uuid references public.applications(id) on delete cascade not null,
  action          text not null,
  previous_status text,
  new_status      text,
  notes           text,
  created_at      timestamptz default now()
);

comment on table public.application_activity_log is 'Timeline of application activity';

-- Index for user lookups
create index idx_activity_log_user on public.application_activity_log (user_id);

-- Index for application lookups
create index idx_activity_log_application on public.application_activity_log (application_id);

-- Enable Row Level Security
alter table public.application_activity_log enable row level security;

-- ============================================================
-- RLS POLICIES: APPLICATION ACTIVITY LOG
-- ============================================================

-- Users can view their own activity log
create policy "Users can view own activity log"
  on public.application_activity_log for select
  using (auth.uid() = user_id);

-- Users can insert their own activity log entries
create policy "Users can insert own activity log"
  on public.application_activity_log for insert
  with check (auth.uid() = user_id);

-- ============================================================
-- TRIGGERS: AUTO-UPDATE TIMESTAMP
-- ============================================================

-- Apply updated_at triggers for application tables
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Create trigger for applications
drop trigger if exists handle_applications_updated_at on public.applications;
create trigger handle_applications_updated_at
  before update on public.applications
  for each row
  execute function public.handle_updated_at();

-- ============================================================
-- TRIGGER: LOG STATUS CHANGES
-- ============================================================

create or replace function public.log_application_status_change()
returns trigger as $$
declare
  old_status text;
begin
  if old.status is distinct from new.status then
    old_status := old.status::text;
    insert into public.application_activity_log (
      user_id,
      application_id,
      action,
      previous_status,
      new_status,
      notes
    ) values (
      new.user_id,
      new.id,
      'status_changed',
      old_status,
      new.status::text,
      new.notes
    );
  end if;
  return new;
end;
$$ language plpgsql;

-- Create trigger for status change logging
drop trigger if exists log_application_status_change_trigger on public.applications;
create trigger log_application_status_change_trigger
  before update on public.applications
  for each row
  execute function public.log_application_status_change();

-- ============================================================
-- VERIFICATION QUERIES
-- ============================================================
-- After running this migration, verify the setup:
--
-- SELECT COUNT(*) FROM public.applications; -- Should be 0
-- SELECT COUNT(*) FROM public.application_activity_log; -- Should be 0
--
-- Test application insert:
-- INSERT INTO public.applications (
--   user_id, course_id, institution_id, application_year, status
-- ) VALUES (
--   gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 2025, 'interested'
-- );
