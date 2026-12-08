-- ============================================================
-- EduPath SA – Course Catalogue RLS Verification
-- Migration: RLS Policy Audit
-- Description: Verifies and documents RLS policies for course
-- catalogue tables
-- ============================================================

-- Verify RLS is enabled on all course catalogue tables
SELECT
  tablename,
  policyname as policy_name,
  permissive,
  cmd as command_type,
  roles as roles,
  qual as using_expression
FROM pg_policies
WHERE tablename IN (
  'institutions',
  'campuses',
  'courses',
  'course_requirements',
  'course_links',
  'course_intakes'
)
ORDER BY tablename, policy_name;

-- Verify indexes exist on course tables
SELECT
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename IN (
  'institutions',
  'campuses',
  'courses',
  'course_requirements',
  'course_links',
  'course_intakes',
  'course_verification_history'
)
ORDER BY tablename, indexname;

-- Verify triggers are in place
SELECT
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE trigger_name LIKE '%_updated_at%'
AND event_object_table IN (
  'institutions',
  'campuses',
  'courses',
  'course_requirements',
  'course_links',
  'course_intakes'
)
ORDER BY event_object_table, trigger_name;

-- Verify foreign key constraints
SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  rc.update_rule,
  rc.delete_rule
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
JOIN information_schema.referential_constraints AS rc
  ON rc.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_name IN (
  'campuses',
  'courses',
  'course_requirements',
  'course_links',
  'course_intakes',
  'course_verification_history'
)
ORDER BY tc.table_name, kcu.column_name;

-- ============================================================
-- Test RLS Policies (run as test users)
-- ============================================================

-- Test 1: Non-admin user viewing active + verified courses
-- Expected: Only courses with is_active=true AND verification_status='verified'
/*
BEGIN;
SET LOCAL ROLE authenticator;
-- Sign in as test user with 'student' role
SELECT auth.signin('student@example.com', 'password');

SELECT COUNT(*) FROM public.courses;
-- Should show count of active+verified courses only

ROLLBACK;
*/

-- Test 2: Admin user viewing all courses
-- Expected: All courses including unverified and inactive
/*
BEGIN;
SET LOCAL ROLE authenticator;
-- Sign in as admin user
SELECT auth.signin('admin@example.com', 'password');

SELECT COUNT(*) FROM public.courses;
-- Should show total count of all courses

ROLLBACK;
*/

-- Test 3: Course requirements visibility
-- Expected: Only requirements for active+verified courses visible
/*
BEGIN;
SET LOCAL ROLE authenticator;
SELECT auth.signin('student@example.com', 'password');

SELECT COUNT(*) FROM public.course_requirements cr
JOIN public.courses c ON c.id = cr.course_id
WHERE c.is_active = true AND c.verification_status = 'verified';

ROLLBACK;
*/

-- ============================================================
-- Manual Verification Checklist
-- ============================================================
-- [ ] 1. All 8 new tables created successfully
-- [ ] 2. All RLS policies applied
-- [ ] 3. Indexes created on frequently queried columns
-- [ ] 4. Triggers set up for auto-updating timestamps
-- [ ] 5. Foreign key constraints working correctly
-- [ ] 6. Default course_categories seeded (13 categories)
-- [ ] 7. Test user can view active+verified courses
-- [ ] 8. Admin user can view all courses
-- [ ] 9. Existing tables not affected
-- [ ] 10. No syntax errors in migration
