-- ============================================================
-- EduPath SA – Funding and Support Schema
-- Migration: Funding Support v1
-- Description: Funding opportunities, cost plans, goals, tasks, support resources
-- ============================================================

-- ============================================================
-- FUNDING OPPORTUNITIES TABLE
-- ============================================================
create table if not exists public.funding_opportunities (
  id                  uuid default gen_random_uuid() primary key,
  provider            text not null,
  opportunity_name    text not null,
  description         text,
  eligibility         text,
  study_fields        text[],
  qualification_req   text,
  min_funding_amount  numeric(12,2),
  max_funding_amount  numeric(12,2),
  opening_date        date,
  closing_date        date,
  official_url        text,
  last_verified       date,
  verification_status text default 'pending' check (verification_status in ('pending', 'verified', 'unverified')),
  created_by          uuid references public.profiles(id),
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

alter table public.funding_opportunities
  add column if not exists provider text,
  add column if not exists opportunity_name text,
  add column if not exists study_fields text[],
  add column if not exists qualification_req text,
  add column if not exists min_funding_amount numeric(12,2),
  add column if not exists max_funding_amount numeric(12,2),
  add column if not exists opening_date date,
  add column if not exists verification_status text default 'pending',
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists name text,
  add column if not exists funder text,
  add column if not exists is_active boolean default true,
  add column if not exists updated_at timestamptz default now();

update public.funding_opportunities
set provider = coalesce(provider, funder, 'Not specified'),
    opportunity_name = coalesce(opportunity_name, name, 'Funding opportunity'),
    verification_status = coalesce(
      verification_status,
      case when is_active then 'pending' else 'unverified' end
    )
where provider is null or opportunity_name is null or verification_status is null;

alter table public.funding_opportunities
  alter column provider set not null,
  alter column opportunity_name set not null,
  alter column name drop not null;

comment on table public.funding_opportunities is 'Funding opportunities database';

-- Index for provider search
create index idx_funding_provider on public.funding_opportunities (lower(provider));

-- Index for opportunity name search
create index idx_funding_name on public.funding_opportunities (lower(opportunity_name));

-- Index for verification status
create index idx_funding_verification on public.funding_opportunities (verification_status);

-- Index for closing date
create index idx_funding_closing on public.funding_opportunities (closing_date);

-- Enable Row Level Security
alter table public.funding_opportunities enable row level security;

-- ============================================================
-- RLS POLICIES: FUNDING OPPORTUNITIES
-- ============================================================

-- Anyone can view verified funding opportunities
drop policy if exists "Anyone can view active funding" on public.funding_opportunities;
drop policy if exists "Admins can manage funding" on public.funding_opportunities;
create policy "Anyone can view verified funding"
  on public.funding_opportunities for select
  using (verification_status = 'verified');

-- Admins can manage all funding
create policy "Admins can manage funding"
  on public.funding_opportunities for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- ============================================================
-- SAVED FUNDING TABLE
-- ============================================================
create table if not exists public.saved_funding (
  id           uuid default gen_random_uuid() primary key,
  user_id      uuid references public.profiles(id) on delete cascade not null,
  funding_id   uuid references public.funding_opportunities(id) on delete cascade not null,
  notes        text,
  created_at   timestamptz default now(),
  unique(user_id, funding_id)
);

comment on table public.saved_funding is 'Learner bookmarks for funding opportunities';

-- Index for user lookups
create index idx_saved_funding_user on public.saved_funding (user_id);

-- Index for funding lookups
create index idx_saved_funding_funding on public.saved_funding (funding_id);

-- Enable Row Level Security
alter table public.saved_funding enable row level security;

-- ============================================================
-- RLS POLICIES: SAVED FUNDING
-- ============================================================

-- Users can manage their own saved funding
create policy "Users can manage own saved funding"
  on public.saved_funding for all
  using (auth.uid() = user_id);

-- ============================================================
-- COST PLANS TABLE
-- ============================================================
create table if not exists public.cost_plans (
  id                 uuid default gen_random_uuid() primary key,
  user_id            uuid references public.profiles(id) on delete cascade not null,
  label              text default 'My Budget',
  institution        text,
  tuition            numeric(12,2) default 0,
  registration       numeric(12,2) default 0,
  accommodation      numeric(12,2) default 0,
  transport          numeric(12,2) default 0,
  food               numeric(12,2) default 0,
  books              numeric(12,2) default 0,
  internet           numeric(12,2) default 0,
  other              numeric(12,2) default 0,
  total_annual       numeric(12,2) generated always as (
    tuition + registration + accommodation + transport + food + books + internet + other
  ) stored,
  total_monthly      numeric(12,2) generated always as (
    (tuition + registration + accommodation + transport + food + books + internet + other) / 12
  ) stored,
  created_at         timestamptz default now(),
  updated_at         timestamptz default now()
);

alter table public.cost_plans
  add column if not exists registration numeric(12,2) default 0,
  add column if not exists internet numeric(12,2) default 0,
  add column if not exists total_annual numeric(12,2) generated always as (
    coalesce(tuition, 0) + coalesce(registration, 0) + coalesce(accommodation, 0) +
    coalesce(transport, 0) + coalesce(food, 0) + coalesce(books, 0) +
    coalesce(internet, 0) + coalesce(other, 0)
  ) stored,
  add column if not exists total_monthly numeric(12,2) generated always as (
    (coalesce(tuition, 0) + coalesce(registration, 0) + coalesce(accommodation, 0) +
    coalesce(transport, 0) + coalesce(food, 0) + coalesce(books, 0) +
    coalesce(internet, 0) + coalesce(other, 0)) / 12
  ) stored;

comment on table public.cost_plans is 'Learner study cost estimates';

-- Index for user lookups
create index idx_cost_plans_user on public.cost_plans (user_id);

-- Enable Row Level Security
alter table public.cost_plans enable row level security;

-- ============================================================
-- RLS POLICIES: COST PLANS
-- ============================================================

-- Users can manage their own cost plans
create policy "Users can manage own cost plans"
  on public.cost_plans for all
  using (auth.uid() = user_id);

-- ============================================================
-- ACADEMIC GOALS TABLE
-- ============================================================
create table if not exists public.academic_goals (
  id            uuid default gen_random_uuid() primary key,
  user_id       uuid references public.profiles(id) on delete cascade not null,
  title         text not null,
  description   text,
  target_date   date,
  current_level text,
  target_level  text,
  category      text default 'academic',
  completed     boolean default false,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

alter table public.academic_goals
  add column if not exists target_date date,
  add column if not exists current_level text,
  add column if not exists target_level text,
  add column if not exists category text default 'academic',
  add column if not exists updated_at timestamptz default now();

comment on table public.academic_goals is 'Learner academic goals';

-- Index for user lookups
create index idx_academic_goals_user on public.academic_goals (user_id);

-- Index for completion status
create index idx_academic_goals_completed on public.academic_goals (completed);

-- Enable Row Level Security
alter table public.academic_goals enable row level security;

-- ============================================================
-- RLS POLICIES: ACADEMIC GOALS
-- ============================================================

-- Users can manage their own goals
create policy "Users can manage own goals"
  on public.academic_goals for all
  using (auth.uid() = user_id);

-- ============================================================
-- PATHWAY TASKS TABLE
-- ============================================================
create table if not exists public.pathway_tasks (
  id             uuid default gen_random_uuid() primary key,
  user_id        uuid references public.profiles(id) on delete cascade not null,
  title          text not null,
  description    text,
  due_date       date,
  priority       text default 'medium' check (priority in ('low', 'medium', 'high')),
  status         text default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  related_funding_id uuid references public.funding_opportunities(id),
  related_course_id  uuid references public.courses(id),
  related_pathway_id uuid references public.recommendation_history(id),
  completed_at   timestamptz,
  created_at     timestamptz default now(),
  updated_at     timestamptz default now()
);

alter table public.pathway_tasks
  add column if not exists description text,
  add column if not exists due_date date,
  add column if not exists priority text default 'medium',
  add column if not exists status text default 'pending'
    check (status in ('pending', 'in_progress', 'completed')),
  add column if not exists related_funding_id uuid references public.funding_opportunities(id),
  add column if not exists related_course_id uuid references public.courses(id),
  add column if not exists related_pathway_id uuid references public.recommendation_history(id),
  add column if not exists completed_at timestamptz,
  add column if not exists updated_at timestamptz default now();

update public.pathway_tasks
set status = 'completed'
where completed = true and status = 'pending';

comment on table public.pathway_tasks is 'Learner tasks from AI recommendations';

-- Index for user lookups
create index idx_pathway_tasks_user on public.pathway_tasks (user_id);

-- Index for status
create index idx_pathway_tasks_status on public.pathway_tasks (status);

-- Enable Row Level Security
alter table public.pathway_tasks enable row level security;

-- ============================================================
-- RLS POLICIES: PATHWAY TASKS
-- ============================================================

-- Users can manage their own tasks
drop policy if exists "Users can manage own tasks" on public.pathway_tasks;
create policy "Users can manage own tasks"
  on public.pathway_tasks for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      saved_pathway_id is null
      or exists (
        select 1 from public.saved_pathways
        where id = saved_pathway_id and user_id = auth.uid()
      )
    )
    and (
      related_pathway_id is null
      or exists (
        select 1 from public.recommendation_history
        where id = related_pathway_id and user_id = auth.uid()
      )
    )
  );

-- ============================================================
-- STUDENT SUPPORT RESOURCES TABLE
-- ============================================================
create table if not exists public.support_resources (
  id             uuid default gen_random_uuid() primary key,
  category       text not null,
  title          text not null,
  description    text,
  content        text,
  contact_name   text,
  contact_email  text,
  contact_phone  text,
  website_url    text,
  province       text,
  is_active      boolean default true,
  created_at     timestamptz default now(),
  updated_at     timestamptz default now()
);

alter table public.support_resources
  add column if not exists content text,
  add column if not exists contact_name text,
  add column if not exists contact_email text,
  add column if not exists contact_phone text,
  add column if not exists updated_at timestamptz default now();

comment on table public.support_resources is 'Student support resources';

-- Index for category search
create index idx_support_category on public.support_resources (category);

-- Index for active status
create index idx_support_active on public.support_resources (is_active);

-- Enable Row Level Security
alter table public.support_resources enable row level security;

-- ============================================================
-- RLS POLICIES: SUPPORT RESOURCES
-- ============================================================

-- Anyone can view active resources
create policy "Anyone can view active support"
  on public.support_resources for select
  using (is_active = true);

-- Admins can manage support resources
create policy "Admins can manage support"
  on public.support_resources for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- ============================================================
-- TRIGGERS: AUTO-UPDATE TIMESTAMP
-- ============================================================

-- Apply updated_at triggers
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Create triggers
drop trigger if exists handle_funding_updated_at on public.funding_opportunities;
create trigger handle_funding_updated_at
  before update on public.funding_opportunities
  for each row
  execute function public.handle_updated_at();

drop trigger if exists handle_cost_plans_updated_at on public.cost_plans;
create trigger handle_cost_plans_updated_at
  before update on public.cost_plans
  for each row
  execute function public.handle_updated_at();

drop trigger if exists handle_academic_goals_updated_at on public.academic_goals;
create trigger handle_academic_goals_updated_at
  before update on public.academic_goals
  for each row
  execute function public.handle_updated_at();

drop trigger if exists handle_pathway_tasks_updated_at on public.pathway_tasks;
create trigger handle_pathway_tasks_updated_at
  before update on public.pathway_tasks
  for each row
  execute function public.handle_updated_at();

drop trigger if exists handle_support_updated_at on public.support_resources;
create trigger handle_support_updated_at
  before update on public.support_resources
  for each row
  execute function public.handle_updated_at();

-- ============================================================
-- VERIFICATION QUERIES
-- ============================================================
-- After running this migration, verify the setup:
--
-- SELECT COUNT(*) FROM public.funding_opportunities; -- Should be 0
-- SELECT COUNT(*) FROM public.saved_funding; -- Should be 0
-- SELECT COUNT(*) FROM public.cost_plans; -- Should be 0
-- SELECT COUNT(*) FROM public.academic_goals; -- Should be 0
-- SELECT COUNT(*) FROM public.pathway_tasks; -- Should be 0
-- SELECT COUNT(*) FROM public.support_resources; -- Should be 0
