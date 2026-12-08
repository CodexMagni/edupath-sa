-- ============================================================
-- EduPath SA – Course Catalogue Database Schema
-- Migration: Course Catalogue v1
-- Description: New tables for curated South African university
-- and college course information
-- ============================================================

-- Enable UUID extension if not already enabled
create extension if not exists "uuid-ossp";

-- ============================================================
-- INSTITUTIONS TABLE
-- ============================================================
create table if not exists public.institutions (
  id                      uuid default gen_random_uuid() primary key,
  institution_name        text not null,
  institution_type        text not null check (institution_type in (
    'Public University',
    'Private University',
    'Public TVET College',
    'Private College',
    'Private Higher Education Institution',
    'Other recognised education provider'
  )),
  official_website        text,
  province                text,
  city                    text,
  physical_address        text,
  logo_url                text,
  general_application_url text,
  contact_email           text,
  contact_number          text,
  description             text,
  accreditation_information text,
  verification_status     text default 'unverified' check (verification_status in (
    'unverified',
    'verified',
    'under_review',
    'rejected'
  )),
  is_active               boolean default true,
  created_at              timestamptz default now(),
  updated_at              timestamptz default now()
);

comment on table public.institutions is 'South African educational institutions offering courses';
comment on column public.institutions.institution_name is 'Official name of the institution';
comment on column public.institutions.institution_type is 'Classification of the institution type';
comment on column public.institutions.verification_status is 'Admin verification status for data accuracy';

-- Unique index: prevent duplicate institution names
create unique index institutions_name_unique on public.institutions (lower(institution_name));

-- Enable Row Level Security
alter table public.institutions enable row level security;

-- ============================================================
-- RLS POLICIES: INSTITUTIONS
-- ============================================================

-- Anyone can view active institutions
create policy "Anyone can view active institutions"
  on public.institutions for select
  using (is_active = true);

-- Admins can view all institutions including inactive
create policy "Admins can view all institutions"
  on public.institutions for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- Admins can manage institutions
create policy "Admins can manage institutions"
  on public.institutions for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- Prevent regular users from setting their own role to admin
create policy "Prevent role escalation"
  on public.profiles for update
  using (
    role in ('content_admin', 'system_admin')
    or not exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- ============================================================
-- CAMPUSES TABLE
-- ============================================================
create table if not exists public.campuses (
  id              uuid default gen_random_uuid() primary key,
  institution_id  uuid references public.institutions(id) on delete cascade not null,
  campus_name     text not null,
  province        text,
  city            text,
  address         text,
  is_active       boolean default true,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

comment on table public.campuses is 'Campus locations for institutions with multiple locations';

-- Index for institution lookups
create index idx_campuses_institution on public.campuses (institution_id);

-- Index for province/city searches
create index idx_campuses_location on public.campuses (province, city);

-- Enable Row Level Security
alter table public.campuses enable row level security;

-- ============================================================
-- RLS POLICIES: CAMPUSES
-- ============================================================

-- Anyone can view active campuses
create policy "Anyone can view active campuses"
  on public.campuses for select
  using (is_active = true);

-- Admins can view all campuses
create policy "Admins can view all campuses"
  on public.campuses for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- Admins can manage campuses
create policy "Admins can manage campuses"
  on public.campuses for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- ============================================================
-- COURSE CATEGORIES (Lookup Table)
-- ============================================================
create table if not exists public.course_categories (
  id              uuid default gen_random_uuid() primary key,
  category_name   text not null unique,
  description     text,
  is_active       boolean default true,
  created_at      timestamptz default now()
);

comment on table public.course_categories is 'Standardized course category taxonomy';

-- Seed default categories
insert into public.course_categories (category_name, description) values
  ('Humanities', 'Arts, languages, literature, history, philosophy'),
  ('Social Sciences', 'Psychology, sociology, social work, economics'),
  ('Business & Commerce', 'Accounting, finance, management, marketing'),
  ('Engineering & Technology', 'Civil, electrical, mechanical, software engineering'),
  ('Computer Science & IT', 'Software development, data science, cybersecurity'),
  ('Health Sciences', 'Medicine, nursing, pharmacy, dentistry'),
  ('Natural Sciences', 'Physics, chemistry, biology, mathematics'),
  ('Education', 'Teaching qualifications, educational psychology'),
  ('Law & Legal Studies', 'LLB, legal advisory, compliance'),
  ('Creative Arts', 'Visual arts, music, drama, design'),
  ('Agriculture & Environmental Studies', 'Agriculture, environmental management'),
  ('Tourism & Hospitality', 'Tourism management, hospitality, events'),
  ('Vocational & Technical', 'Trades, technical certificates, apprenticeships')
on conflict (category_name) do nothing;

-- ============================================================
-- COURSES TABLE
-- ============================================================
create table if not exists public.courses (
  id                    uuid default gen_random_uuid() primary key,
  institution_id        uuid references public.institutions(id) on delete cascade not null,
  campus_id             uuid references public.campuses(id) on delete set null,
  course_name           text not null,
  qualification_type    text not null check (qualification_type in (
    'Certificate',
    'Diploma',
    'Degree (Bachelor)',
    'Honours Degree',
    'Master''s Degree',
    'Doctoral Degree',
    'Short Course',
    'Micro-credential'
  )),
  faculty               text,
  department            text,
  course_category       text references public.course_categories(category_name),
  description           text,
  duration_years        integer check (duration_years >= 1 and duration_years <= 10),
  study_mode            text check (study_mode in ('Full-time', 'Part-time', 'Distance', 'Blended')),
  minimum_aps           integer check (minimum_aps >= 0 and minimum_aps <= 42),
  province              text,
  is_active             boolean default true,
  verification_status   text default 'unverified' check (verification_status in (
    'unverified',
    'verified',
    'under_review',
    'rejected'
  )),
  last_verified_at      timestamptz,
  created_at            timestamptz default now(),
  updated_at            timestamptz default now()
);

comment on table public.courses is 'Course offerings from South African institutions';
comment on column public.courses.institution_id is 'Link to the offering institution';
comment on column public.courses.minimum_aps is 'Minimum Admission Point Score (null if not applicable)';
comment on column public.courses.verification_status is 'Admin verification status for data accuracy';

-- Composite unique index: prevent duplicate courses within same institution
create unique index courses_institution_name_unique on public.courses (
  institution_id,
  lower(course_name),
  qualification_type
);

-- Index on institution lookups
create index idx_courses_institution on public.courses (institution_id);

-- Index on campus lookups
create index idx_courses_campus on public.courses (campus_id);

-- Index on province searches
create index idx_courses_province on public.courses (province);

-- Index on category searches
create index idx_courses_category on public.courses (course_category);

-- Index on APS requirements
create index idx_courses_minimum_aps on public.courses (minimum_aps) where minimum_aps is not null;

-- Index on active courses
create index idx_courses_active on public.courses (is_active, verification_status);

-- Enable Row Level Security
alter table public.courses enable row level security;

-- ============================================================
-- RLS POLICIES: COURSES
-- ============================================================

-- Anyone can view active and verified courses
create policy "Anyone can view active verified courses"
  on public.courses for select
  using (is_active = true and verification_status = 'verified');

-- Admins can view all courses
create policy "Admins can view all courses"
  on public.courses for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- Admins can manage courses
create policy "Admins can manage courses"
  on public.courses for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- ============================================================
-- COURSE REQUIREMENTS TABLE
-- ============================================================
create table if not exists public.course_requirements (
  id                    uuid default gen_random_uuid() primary key,
  course_id             uuid references public.courses(id) on delete cascade not null,
  subject_name          text not null,
  minimum_percentage    integer check (minimum_percentage >= 0 and minimum_percentage <= 100),
  is_compulsory         boolean default true,
  accepted_alternatives text,
  requirement_description text,
  source_url            text,
  created_at            timestamptz default now(),
  updated_at            timestamptz default now()
);

comment on table public.course_requirements is 'Subject-specific admission requirements for courses';
comment on column public.course_requirements.subject_name is 'Name of the required subject (e.g., Mathematics, Physical Sciences)';
comment on column public.course_requirements.minimum_percentage is 'Minimum percentage required (null if pass only)';
comment on column public.course_requirements.accepted_alternatives is 'Alternative subjects that satisfy this requirement';

-- Index on course lookups
create index idx_course_requirements_course on public.course_requirements (course_id);

-- Index on subject searches
create index idx_course_requirements_subject on public.course_requirements (subject_name);

-- Enable Row Level Security
alter table public.course_requirements enable row level security;

-- ============================================================
-- RLS POLICIES: COURSE REQUIREMENTS
-- ============================================================

-- Anyone can view requirements for active verified courses
create policy "Anyone can view course requirements"
  on public.course_requirements for select
  using (
    exists (
      select 1 from public.courses
      where id = course_requirements.course_id
      and is_active = true
      and verification_status = 'verified'
    )
  );

-- Admins can view all requirements
create policy "Admins can view all course requirements"
  on public.course_requirements for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- Admins can manage requirements
create policy "Admins can manage course requirements"
  on public.course_requirements for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- ============================================================
-- COURSE LINKS TABLE
-- ============================================================
create table if not exists public.course_links (
  id              uuid default gen_random_uuid() primary key,
  course_id       uuid references public.courses(id) on delete cascade not null,
  link_type       text not null check (link_type in (
    'COURSE_INFORMATION',
    'APPLICATION',
    'PROSPECTUS',
    'ADMISSION_REQUIREMENTS',
    'FUNDING',
    'CAMPUS_INFORMATION',
    'OTHER'
  )),
  title           text,
  url             text not null,
  is_active       boolean default true,
  display_order   integer default 0,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

comment on table public.course_links is 'Related links for courses (application, information, funding)';
comment on column public.course_links.link_type is 'Category of the link';

-- Index on course lookups
create index idx_course_links_course on public.course_links (course_id);

-- Index on link type
create index idx_course_links_type on public.course_links (link_type);

-- Index on active links
create index idx_course_links_active on public.course_links (course_id, is_active);

-- Enable Row Level Security
alter table public.course_links enable row level security;

-- ============================================================
-- RLS POLICIES: COURSE LINKS
-- ============================================================

-- Anyone can view active links for active verified courses
create policy "Anyone can view course links"
  on public.course_links for select
  using (
    is_active = true
    and exists (
      select 1 from public.courses
      where id = course_links.course_id
      and is_active = true
      and verification_status = 'verified'
    )
  );

-- Admins can view all links
create policy "Admins can view all course links"
  on public.course_links for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- Admins can manage links
create policy "Admins can manage course links"
  on public.course_links for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- ============================================================
-- COURSE INTAKES TABLE
-- ============================================================
create table if not exists public.course_intakes (
  id               uuid default gen_random_uuid() primary key,
  course_id        uuid references public.courses(id) on delete cascade not null,
  academic_year    integer not null check (academic_year >= 2024 and academic_year <= 2040),
  opening_date     date,
  closing_date     date,
  application_status text default 'open' check (application_status in (
    'open',
    'closing_soon',
    'closed',
    'pending'
  )),
  notes            text,
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);

comment on table public.course_intakes is 'Academic year intake periods for courses';
comment on column public.course_intakes.academic_year is 'The academic year (e.g., 2025 for 2025 intake)';

-- Composite unique index: prevent duplicate intakes for same course/year
create unique index course_intakes_unique on public.course_intakes (course_id, academic_year);

-- Index on course lookups
create index idx_course_intakes_course on public.course_intakes (course_id);

-- Index on academic year
create index idx_course_intakes_year on public.course_intakes (academic_year);

-- Index on closing dates (for deadline notifications)
create index idx_course_intakes_closing on public.course_intakes (closing_date)
  where application_status = 'open' and closing_date is not null;

-- Index on closing soon status
create index idx_course_intakes_closing_soon on public.course_intakes (closing_date)
  where application_status = 'closing_soon' and closing_date is not null;

-- Enable Row Level Security
alter table public.course_intakes enable row level security;

-- ============================================================
-- RLS POLICIES: COURSE INTAKES
-- ============================================================

-- Anyone can view intakes for active verified courses
create policy "Anyone can view course intakes"
  on public.course_intakes for select
  using (
    exists (
      select 1 from public.courses
      where id = course_intakes.course_id
      and is_active = true
      and verification_status = 'verified'
    )
  );

-- Admins can view all intakes
create policy "Admins can view all course intakes"
  on public.course_intakes for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- Admins can manage intakes
create policy "Admins can manage course intakes"
  on public.course_intakes for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('content_admin', 'system_admin')
    )
  );

-- ============================================================
-- COURSE VERIFICATION HISTORY TABLE
-- ============================================================
create table if not exists public.course_verification_history (
  id               uuid default gen_random_uuid() primary key,
  course_id        uuid references public.courses(id) on delete cascade not null,
  verification_status text not null check (verification_status in (
    'unverified',
    'verified',
    'under_review',
    'rejected'
  )),
  verified_by      uuid references public.profiles(id) on delete set null,
  source_url       text,
  verification_notes text,
  verified_at      timestamptz default now()
);

comment on table public.course_verification_history is 'Audit trail for course verification status changes';
comment on column public.course_verification_history.verified_by is 'Admin who performed the verification';

-- Index on course lookups
create index idx_verification_history_course on public.course_verification_history (course_id);

-- Index on verified_by
create index idx_verification_history_by on public.course_verification_history (verified_by);

-- Index on date
create index idx_verification_history_date on public.course_verification_history (verified_at);

-- Enable Row Level Security
alter table public.course_verification_history enable row level security;

-- ============================================================
-- RLS POLICIES: VERIFICATION HISTORY
-- ============================================================

-- Anyone can view verification history
create policy "Anyone can view verification history"
  on public.course_verification_history for select
  using (true);

-- ============================================================
-- TRIGGERS: AUTO-UPDATE TIMESTAMP
-- ============================================================

create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Apply to institutions
drop trigger if exists set_institutions_updated_at on public.institutions;
create trigger set_institutions_updated_at
  before update on public.institutions
  for each row execute procedure public.handle_updated_at();

-- Apply to campuses
drop trigger if exists set_campuses_updated_at on public.campuses;
create trigger set_campuses_updated_at
  before update on public.campuses
  for each row execute procedure public.handle_updated_at();

-- Apply to courses
drop trigger if exists set_courses_updated_at on public.courses;
create trigger set_courses_updated_at
  before update on public.courses
  for each row execute procedure public.handle_updated_at();

-- Apply to course_requirements
drop trigger if exists set_course_requirements_updated_at on public.course_requirements;
create trigger set_course_requirements_updated_at
  before update on public.course_requirements
  for each row execute procedure public.handle_updated_at();

-- Apply to course_links
drop trigger if exists set_course_links_updated_at on public.course_links;
create trigger set_course_links_updated_at
  before update on public.course_links
  for each row execute procedure public.handle_updated_at();

-- Apply to course_intakes
drop trigger if exists set_course_intakes_updated_at on public.course_intakes;
create trigger set_course_intakes_updated_at
  before update on public.course_intakes
  for each row execute procedure public.handle_updated_at();

-- ============================================================
-- EXISTING TABLES PRESERVATION
-- ============================================================
-- The following existing tables are NOT modified:
--   - profiles
--   - student_subjects
--   - applications
--   - funding_opportunities
--   - saved_funding
--   - cost_plans
--   - academic_goals
--   - support_resources
--   - pathway_recommendations
--   - saved_pathways
--   - pathway_tasks
--   - student_experiences

-- ============================================================
-- MIGRATION VERIFICATION QUERY
-- ============================================================
-- After running this migration, verify the setup:
--
-- SELECT table_name FROM information_schema.tables
-- WHERE table_schema = 'public'
-- AND table_name IN (
--   'institutions', 'campuses', 'courses', 'course_requirements',
--   'course_links', 'course_intakes', 'course_verification_history'
-- )
-- ORDER BY table_name;
--
-- SELECT COUNT(*) as institution_count FROM public.institutions;
-- SELECT COUNT(*) as course_count FROM public.courses;
-- SELECT COUNT(*) as category_count FROM public.course_categories;
