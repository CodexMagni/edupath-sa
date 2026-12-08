create table if not exists public.educational_content (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 200),
  summary text,
  body text not null check (length(trim(body)) > 0),
  content_type text not null check (content_type in (
    'article',
    'study_resource',
    'career_guidance',
    'funding_content',
    'student_support',
    'announcement'
  )),
  status text not null default 'draft' check (status in (
    'draft',
    'pending_review',
    'published',
    'archived'
  )),
  created_by uuid not null references public.profiles(id) on delete cascade,
  reviewed_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_educational_content_status_type
  on public.educational_content(status, content_type);
create index if not exists idx_educational_content_author_updated
  on public.educational_content(created_by, updated_at desc);

alter table public.educational_content enable row level security;

create policy "Readers can view published educational content"
  on public.educational_content for select
  using (
    status = 'published'
    or created_by = auth.uid()
    or exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('admin', 'system_admin')
    )
  );

create policy "Content managers create their own drafts"
  on public.educational_content for insert
  with check (
    created_by = auth.uid()
    and status = 'draft'
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'content_admin'
    )
  );

create policy "Content managers edit their own drafts"
  on public.educational_content for update
  using (
    created_by = auth.uid()
    and status in ('draft', 'pending_review')
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'content_admin'
    )
  )
  with check (
    created_by = auth.uid()
    and status in ('draft', 'pending_review')
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'content_admin'
    )
  );

create policy "Admins review educational content"
  on public.educational_content for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('admin', 'system_admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('admin', 'system_admin')
    )
  );

create policy "Content managers delete their own drafts"
  on public.educational_content for delete
  using (
    created_by = auth.uid()
    and status = 'draft'
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'content_admin'
    )
  );

create policy "Admins manage educational content"
  on public.educational_content for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('admin', 'system_admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('admin', 'system_admin')
    )
  );

create or replace function public.set_educational_content_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_educational_content_updated_at
  before update on public.educational_content
  for each row
  execute function public.set_educational_content_updated_at();
