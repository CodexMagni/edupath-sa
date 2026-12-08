-- ============================================================
-- EduPath SA – RBAC tables and server-side authorization
-- ============================================================

create table if not exists public.user_roles (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('learner','admin','staff','content_admin','system_admin')),
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, role)
);

create table if not exists public.role_permissions (
  id uuid default gen_random_uuid() primary key,
  role text not null check (role in ('learner','admin','staff','content_admin','system_admin')),
  permission text not null,
  description text,
  created_at timestamptz not null default now(),
  unique (role, permission)
);

create table if not exists public.staff_assignments (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  assignment_type text not null,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_activity_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text,
  target_id uuid,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_roles_user_id on public.user_roles(user_id);
create index if not exists idx_user_roles_role on public.user_roles(role);
create index if not exists idx_role_permissions_role on public.role_permissions(role);
create index if not exists idx_staff_assignments_user_id on public.staff_assignments(user_id);
create index if not exists idx_admin_activity_logs_user_id on public.admin_activity_logs(user_id);

create or replace function public.current_user_has_role(required_role text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = required_role
  );
$$;

create or replace function public.user_has_permission(required_permission text, target_user_id uuid default auth.uid())
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    left join public.user_roles ur on ur.user_id = p.id
    left join public.role_permissions rp on rp.role = ur.role
    where p.id = target_user_id
      and rp.permission = required_permission
  );
$$;

alter table public.user_roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.staff_assignments enable row level security;
alter table public.admin_activity_logs enable row level security;

create policy "Users can read own role assignments"
  on public.user_roles for select
  using (auth.uid() = user_id or public.current_user_has_role('system_admin'));

create policy "Admins can manage role assignments"
  on public.user_roles for all
  using (
    public.current_user_has_role('system_admin')
  )
  with check (
    public.current_user_has_role('system_admin')
  );

create policy "Admins can read permissions"
  on public.role_permissions for select
  using (
    public.current_user_has_role('system_admin')
    or public.current_user_has_role('admin')
    or public.current_user_has_role('staff')
  );

create policy "Admins can manage staff assignments"
  on public.staff_assignments for all
  using (
    public.current_user_has_role('system_admin')
    or public.current_user_has_role('admin')
  )
  with check (
    public.current_user_has_role('system_admin')
    or public.current_user_has_role('admin')
  );

create policy "Staff can read their own assignments"
  on public.staff_assignments for select
  using (auth.uid() = user_id);

create policy "Users can read their own activity logs"
  on public.admin_activity_logs for select
  using (auth.uid() = user_id or public.current_user_has_role('system_admin'));

create policy "Admins can write activity logs"
  on public.admin_activity_logs for insert
  with check (
    public.current_user_has_role('system_admin')
  );

create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger update_user_roles_updated_at
  before update on public.user_roles
  for each row
  execute function public.update_updated_at_column();

create trigger update_admin_activity_logs_updated_at
  before update on public.admin_activity_logs
  for each row
  execute function public.update_updated_at_column();

insert into public.role_permissions (role, permission, description)
values
  ('system_admin', 'system.settings.manage', 'Manage global settings and security controls'),
  ('system_admin', 'users.manage', 'Create and manage administrator and staff accounts'),
  ('system_admin', 'roles.assign', 'Assign privileged roles and permissions'),
  ('system_admin', 'reports.view', 'View platform-wide security and operational reports'),
  ('admin', 'institutions.manage', 'Create and update institutions and campuses'),
  ('admin', 'courses.manage', 'Create and verify course records'),
  ('admin', 'bulk_import.manage', 'Import and review course data files'),
  ('admin', 'funding.manage', 'Manage bursary and funding content'),
  ('staff', 'courses.review', 'Review assigned courses and link quality'),
  ('staff', 'support.view', 'View support requests and operational reports'),
  ('content_admin', 'content.manage', 'Create and publish educational resources'),
  ('content_admin', 'content.review', 'Submit and review content drafts'),
  ('learner', 'profile.manage', 'Manage own learner profile'),
  ('learner', 'applications.manage', 'Manage own application tracking'),
  ('learner', 'saved_courses.manage', 'Save and compare courses'),
  ('learner', 'ai.recommendations.request', 'Request personalised course recommendations')
on conflict (role, permission) do nothing;

insert into public.user_roles (user_id, role)
select id, role
from public.profiles
where role in ('learner', 'admin', 'staff', 'content_admin', 'system_admin')
on conflict (user_id, role) do nothing;

create or replace function public.sync_profile_role_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.user_roles
  where user_id = new.id
    and role <> new.role;

  insert into public.user_roles (user_id, role, assigned_by)
  values (new.id, new.role, auth.uid())
  on conflict (user_id, role) do update
    set updated_at = now();

  return new;
end;
$$;

drop trigger if exists sync_profile_role_assignment on public.profiles;
create trigger sync_profile_role_assignment
  after insert or update of role on public.profiles
  for each row
  execute function public.sync_profile_role_assignment();

create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_is_sysadmin boolean;
begin
  if auth.uid() is null then
    return new;
  end if;

  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'system_admin'
  ) into caller_is_sysadmin;

  if tg_op = 'INSERT' and new.role is distinct from 'learner' and not caller_is_sysadmin then
    raise exception 'Only a SysAdmin can assign privileged roles'
      using errcode = '42501';
  end if;

  if tg_op = 'UPDATE' and new.role is distinct from old.role and not caller_is_sysadmin then
    raise exception 'Only a SysAdmin can change user roles'
      using errcode = '42501';
  end if;

  return new;
end;
$$;
