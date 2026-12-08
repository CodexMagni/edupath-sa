-- ============================================================
-- EduPath SA – Admin Dashboard Database Schema
-- Migration: Admin Dashboard v1
-- Description: Activity logs and role management for admin
-- ============================================================

-- ============================================================
-- ACTIVITY LOGS TABLE
-- ============================================================
create table if not exists public.activity_logs (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete set null,
  user_email      text,
  user_role       text,
  action          text not null check (action in (
    'institution_created',
    'institution_updated',
    'institution_deleted',
    'institution_verified',
    'institution_activated',
    'institution_deactivated',
    'campus_created',
    'campus_updated',
    'campus_deleted',
    'course_created',
    'course_updated',
    'course_archived',
    'course_verified',
    'course_requirements_updated',
    'course_link_created',
    'course_link_updated',
    'course_link_deleted',
    'intake_created',
    'intake_updated',
    'intake_deleted',
    'bulk_import_performed',
    'role_updated',
    'staff_created',
    'staff_deleted',
    'settings_updated'
  )),
  table_name      text,
  record_id       uuid,
  details         jsonb,
  ip_address      text,
  user_agent      text,
  created_at      timestamptz default now()
);

comment on table public.activity_logs is 'Audit trail for all administrative actions';

-- Index for user lookups
create index idx_activity_logs_user on public.activity_logs (user_id);

-- Index for action type
create index idx_activity_logs_action on public.activity_logs (action);

-- Index for table name
create index idx_activity_logs_table on public.activity_logs (table_name);

-- Index for date range queries
create index idx_activity_logs_created on public.activity_logs (created_at);

-- Index for combined queries
create index idx_activity_logs复合 on public.activity_logs (user_id, created_at DESC);

-- Enable Row Level Security
alter table public.activity_logs enable row level security;

-- ============================================================
-- RLS POLICIES: ACTIVITY LOGS
-- ============================================================

-- Only admins can view activity logs (read-only)
create policy "Admins can view activity logs"
  on public.activity_logs for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- Only admins can insert activity logs
create policy "Admins can insert activity logs"
  on public.activity_logs for insert
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- ============================================================
-- STAFF MANAGEMENT TABLE
-- ============================================================
create table if not exists public.staff (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete cascade not null,
  staff_id        text not null unique,
  first_name      text not null,
  last_name       text not null,
  email           text not null,
  phone           text,
  position        text not null,
  department      text,
  role            text not null check (role in ('admin', 'staff', 'viewer')) default 'staff',
  is_active       boolean default true,
  last_login      timestamptz,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

comment on table public.staff is 'Staff members with admin access';

-- Index for user lookups
create index idx_staff_user on public.staff (user_id);

-- Index for email
create index idx_staff_email on public.staff (email);

-- Index for role
create index idx_staff_role on public.staff (role);

-- Index for active staff
create index idx_staff_active on public.staff (is_active);

-- Enable Row Level Security
alter table public.staff enable row level security;

-- ============================================================
-- RLS POLICIES: STAFF
-- ============================================================

-- Only admins can view staff
create policy "Admins can view staff"
  on public.staff for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- Only admins can manage staff
create policy "Admins can manage staff"
  on public.staff for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- ============================================================
-- INSTITUTION VERIFICATION QUEUE TABLE
-- ============================================================
create table if not exists public.verification_queue (
  id              uuid default gen_random_uuid() primary key,
  institution_id  uuid references public.institutions(id) on delete cascade,
  course_id       uuid references public.courses(id) on delete cascade,
  submitted_by    uuid references public.profiles(id) on delete set null,
  submitted_at    timestamptz default now(),
  status          text default 'pending' check (status in (
    'pending',
    'in_review',
    'verified',
    'rejected'
  )),
  verified_by     uuid references public.profiles(id) on delete set null,
  verified_at     timestamptz,
  rejection_reason text,
  created_at      timestamptz default now()
);

comment on table public.verification_queue is 'Queue for course/institution verification';

-- Index for status
create index idx_verification_queue_status on public.verification_queue (status);

-- Index for submitted_by
create index idx_verification_queue_submitted on public.verification_queue (submitted_by);

-- Index for institution
create index idx_verification_queue_institution on public.verification_queue (institution_id);

-- Index for course
create index idx_verification_queue_course on public.verification_queue (course_id);

-- Enable Row Level Security
alter table public.verification_queue enable row level security;

-- ============================================================
-- RLS POLICIES: VERIFICATION QUEUE
-- ============================================================

-- Anyone can view verification queue (public transparency)
create policy "Anyone can view verification queue"
  on public.verification_queue for select
  using (true);

-- Admins can manage verification queue
create policy "Admins can manage verification queue"
  on public.verification_queue for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- ============================================================
-- BULK IMPORT HISTORY TABLE
-- ============================================================
create table if not exists public.bulk_imports (
  id              uuid default gen_random_uuid() primary key,
  imported_by     uuid references public.profiles(id) on delete set null,
  file_name       text,
  file_type       text not null check (file_type in ('csv', 'json', 'xlsx')),
  total_records   integer,
  successful      integer default 0,
  failed          integer default 0,
  failed_records  jsonb,
  status          text default 'processing' check (status in (
    'processing',
    'completed',
    'failed'
  )),
  started_at      timestamptz default now(),
  completed_at    timestamptz,
  created_at      timestamptz default now()
);

comment on table public.bulk_imports is 'History of bulk import operations';

-- Index for imported_by
create index idx_bulk_imports_user on public.bulk_imports (imported_by);

-- Index for status
create index idx_bulk_imports_status on public.bulk_imports (status);

-- Index for date range
create index idx_bulk_imports_date on public.bulk_imports (created_at);

-- Enable Row Level Security
alter table public.bulk_imports enable row level security;

-- ============================================================
-- RLS POLICIES: BULK IMPORTS
-- ============================================================

-- Only admins can view bulk imports
create policy "Admins can view bulk imports"
  on public.bulk_imports for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- Only admins can create bulk imports
create policy "Admins can create bulk imports"
  on public.bulk_imports for insert
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- ============================================================
-- DASHBOARD WIDGET SETTINGS TABLE
-- ============================================================
create table if not exists public.dashboard_widgets (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete cascade,
  widget_name     text not null,
  widget_type     text not null check (widget_type in (
    'statistics',
    'chart',
    'table',
    'quick_actions',
    'recent_activity'
  )),
  widget_order    integer default 0,
  is_visible      boolean default true,
  settings        jsonb,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now(),
  unique(user_id, widget_name)
);

comment on table public.dashboard_widgets is 'Customizable dashboard widget settings';

-- Index for user lookups
create index idx_dashboard_widgets_user on public.dashboard_widgets (user_id);

-- Enable Row Level Security
alter table public.dashboard_widgets enable row level security;

-- ============================================================
-- RLS POLICIES: DASHBOARD WIDGETS
-- ============================================================

-- Users can manage their own dashboard widgets
create policy "Users can manage own widgets"
  on public.dashboard_widgets for all
  using (auth.uid() = user_id);

-- ============================================================
-- SEARCH HISTORY TABLE
-- ============================================================
create table if not exists public.search_history (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references public.profiles(id) on delete set null,
  search_query    text not null,
  search_type     text not null check (search_type in (
    'institution',
    'course',
    'campus',
    'all'
  )),
  results_count   integer,
  filters_applied jsonb,
  created_at      timestamptz default now()
);

comment on table public.search_history is 'Administrative search history';

-- Index for user lookups
create index idx_search_history_user on public.search_history (user_id);

-- Index for date range
create index idx_search_history_date on public.search_history (created_at);

-- Enable Row Level Security
alter table public.search_history enable row level security;

-- ============================================================
-- RLS POLICIES: SEARCH HISTORY
-- ============================================================

-- Only admins can view search history
create policy "Admins can view search history"
  on public.search_history for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- Only admins can create search history
create policy "Admins can create search history"
  on public.search_history for insert
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- ============================================================
-- TRIGGERS: AUTO-UPDATE TIMESTAMP
-- ============================================================

-- Staff table
drop trigger if exists set_staff_updated_at on public.staff;
create trigger set_staff_updated_at
  before update on public.staff
  for each row execute procedure public.handle_updated_at();

-- Dashboard widgets table
drop trigger if exists set_dashboard_widgets_updated_at on public.dashboard_widgets;
create trigger set_dashboard_widgets_updated_at
  before update on public.dashboard_widgets
  for each row execute procedure public.handle_updated_at();

-- ============================================================
-- CREATE ACTIVITY LOG FUNCTION
-- ============================================================
create or replace function public.log_activity(
  p_action text,
  p_table_name text DEFAULT NULL,
  p_record_id uuid DEFAULT NULL,
  p_details jsonb DEFAULT NULL,
  p_ip_address text DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
returns uuid
language plpgsql
security definer
set search_path = public as $$
declare
  v_user_id uuid;
  v_user_email text;
  v_user_role text;
  v_result_id uuid;
begin
  -- Get current user info
  v_user_id := auth.uid();
  
  if v_user_id is not null then
    select 
      email,
      role
    into 
      v_user_email,
      v_user_role
    from public.profiles
    where id = v_user_id;
  end if;
  
  -- Insert activity log
  insert into public.activity_logs (
    user_id,
    user_email,
    user_role,
    action,
    table_name,
    record_id,
    details,
    ip_address,
    user_agent
  ) values (
    v_user_id,
    coalesce(v_user_email, 'unknown'),
    coalesce(v_user_role, 'unknown'),
    p_action,
    p_table_name,
    p_record_id,
    p_details,
    p_ip_address,
    p_user_agent
  )
  returning id into v_result_id;
  
  return v_result_id;
end;
$$;

comment on function public.log_activity is 'Log administrative actions for audit trail';

-- ============================================================
-- SAMPLE DATA: DEFAULT STAFF
-- ============================================================
-- Note: Staff records should be created through the admin interface
-- This is just a template for reference:
/*
INSERT INTO public.staff (
  user_id, staff_id, first_name, last_name, email, phone, position, department, role, is_active
) VALUES (
  'user-uuid-here', 'ADM001', 'System', 'Admin', 'admin@edupathsa.co.za', 
  '+27 12 345 6789', 'System Administrator', 'IT', 'admin', true
);
*/

-- ============================================================
-- VERIFICATION QUERIES
-- ============================================================
-- After running this migration, verify the setup:
--
-- SELECT COUNT(*) FROM public.activity_logs; -- Should be 0 initially
-- SELECT COUNT(*) FROM public.staff; -- Should be 0 initially
-- SELECT COUNT(*) FROM public.verification_queue; -- Should be 0 initially
-- SELECT COUNT(*) FROM public.bulk_imports; -- Should be 0 initially
--
-- Test activity log function:
-- SELECT public.log_activity('test_action', 'test_table', null, '{"test": "data"}');
-- SELECT * FROM public.activity_logs;
