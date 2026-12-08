-- ============================================================
-- EduPath SA – Role System Update
-- Migration: Role System v2
-- Description: Update role system to support admin portal
-- ============================================================

-- Drop the existing role enum if it exists
-- (Note: This will need to be done manually if there's existing data)
-- ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

-- Update profiles table to support new roles
-- The role column already exists in the schema, we're just updating it

-- Add new roles to the profiles table
-- Note: This requires updating the CHECK constraint
-- Since PostgreSQL doesn't support ALTER CONSTRAINT directly,
-- we need to drop and recreate the constraint

-- ============================================================
-- UPDATE EXISTING PROFILES
-- ============================================================

-- Update existing profiles to use new role names
-- 'student' -> 'learner'
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
UPDATE public.profiles
SET role = 'learner'
WHERE role = 'student';

UPDATE public.profiles
SET role = 'staff'
WHERE role = 'support_adviser';

ALTER TABLE public.profiles
ADD CONSTRAINT profiles_role_check
CHECK (role IN ('learner', 'admin', 'staff', 'content_admin', 'system_admin'));

ALTER TABLE public.profiles ALTER COLUMN role SET DEFAULT 'learner';

-- Create migration index
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles (role);

-- ============================================================
-- CREATE DEFAULT STAFF RECORDS
-- ============================================================

-- Create a default admin staff record
-- Note: Replace 'admin-user-id' with the actual user ID from auth.users
/*
INSERT INTO public.staff (
  user_id, staff_id, first_name, last_name, email, phone, position, department, role, is_active
) VALUES (
  'admin-user-id-here', 'ADM001', 'System', 'Administrator', 'admin@edupathsa.co.za',
  '+27 12 345 6789', 'System Administrator', 'IT', 'admin', true
)
ON CONFLICT (staff_id) DO NOTHING;
*/

-- ============================================================
-- UPDATE RLS POLICIES FOR NEW ROLES
-- ============================================================

-- Update existing policies to recognize new roles

-- Admins can manage courses
DROP POLICY IF EXISTS "Admins can manage courses" ON public.courses;
CREATE POLICY "Admins can manage courses"
  ON public.courses for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- Admins can manage institutions
DROP POLICY IF EXISTS "Admins can manage institutions" ON public.institutions;
CREATE POLICY "Admins can manage institutions"
  ON public.institutions for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'system_admin')
    )
  );

-- Staff can view certain resources
DROP POLICY IF EXISTS "Staff can view certain resources" ON public.courses;
CREATE POLICY "Staff can view certain resources"
  ON public.courses for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid()
      and role in ('admin', 'staff', 'system_admin')
    )
  );

-- ============================================================
-- ADDITIONAL INDEXES FOR ROLE QUERIES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_profiles_role_learner ON public.profiles (role) WHERE role = 'learner';
CREATE INDEX IF NOT EXISTS idx_profiles_role_admin ON public.profiles (role) WHERE role = 'admin';
CREATE INDEX IF NOT EXISTS idx_profiles_role_staff ON public.profiles (role) WHERE role = 'staff';

-- ============================================================
-- VERIFICATION QUERIES
-- ============================================================
-- After running this migration, verify the setup:
--
-- SELECT role, COUNT(*) FROM public.profiles GROUP BY role;
-- SELECT * FROM pg_indexes WHERE indexname LIKE '%role%';
--
-- Test new role query:
-- SELECT * FROM public.profiles WHERE role IN ('admin', 'system_admin');
