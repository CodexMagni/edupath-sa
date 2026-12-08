-- ============================================================
-- EduPath SA – Migration Testing Script
-- Description: Comprehensive test queries to verify the
-- course catalogue migration
-- ============================================================

-- ============================================================
-- SECTION 1: TABLE VERIFICATION
-- ============================================================

-- 1.1 Verify all new tables exist
PRINT '=== SECTION 1.1: Verify New Tables Exist ===';

SELECT 
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
  'institutions',
  'campuses',
  'courses',
  'course_categories',
  'course_requirements',
  'course_links',
  'course_intakes',
  'course_verification_history'
)
ORDER BY table_name;

-- 1.2 Verify existing tables were NOT modified
PRINT '=== SECTION 1.2: Verify Existing Tables Still Exist ===';

SELECT 
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
  'profiles',
  'student_subjects',
  'applications',
  'funding_opportunities',
  'saved_funding',
  'cost_plans',
  'academic_goals',
  'support_resources',
  'pathway_recommendations',
  'saved_pathways',
  'pathway_tasks',
  'student_experiences'
)
ORDER BY table_name;

-- ============================================================
-- SECTION 2: INDEX VERIFICATION
-- ============================================================

PRINT '=== SECTION 2: Index Verification ===';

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

-- ============================================================
-- SECTION 3: FOREIGN KEY VERIFICATION
-- ============================================================

PRINT '=== SECTION 3: Foreign Key Constraints ===';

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
-- SECTION 4: UNIQUE CONSTRAINTS
-- ============================================================

PRINT '=== SECTION 4: Unique Constraints ===';

SELECT
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type
FROM information_schema.table_constraints AS tc
WHERE tc.constraint_type = 'UNIQUE'
AND tc.table_name IN (
  'institutions',
  'courses',
  'course_intakes'
)
ORDER BY tc.table_name;

-- ============================================================
-- SECTION 5: RLS POLICIES VERIFICATION
-- ============================================================

PRINT '=== SECTION 5: RLS Policies ===';

SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  cmd AS command_type,
  rolname AS role,
  qual AS using_expression
FROM pg_policies
WHERE tablename IN (
  'institutions',
  'campuses',
  'courses',
  'course_requirements',
  'course_links',
  'course_intakes',
  'course_verification_history'
)
ORDER BY tablename, policyname;

-- ============================================================
-- SECTION 6: TRIGGERS VERIFICATION
-- ============================================================

PRINT '=== SECTION 6: Triggers ===';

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

-- ============================================================
-- SECTION 7: DEFAULT CATEGORIES VERIFICATION
-- ============================================================

PRINT '=== SECTION 7: Default Course Categories ===';

SELECT 
  category_name,
  description,
  is_active
FROM public.course_categories
ORDER BY category_name;

-- ============================================================
-- SECTION 8: SEED DATA VERIFICATION (Run after seeding)
-- ============================================================

PRINT '=== SECTION 8: Seed Data Counts ===';

SELECT 'Institutions' as table_name, COUNT(*) as count FROM public.institutions
UNION ALL
SELECT 'Campuses', COUNT(*) FROM public.campuses
UNION ALL
SELECT 'Courses', COUNT(*) FROM public.courses
UNION ALL
SELECT 'Course Categories', COUNT(*) FROM public.course_categories;

-- ============================================================
-- SECTION 9: INSTITUTION TYPE BREAKDOWN
-- ============================================================

PRINT '=== SECTION 9: Institution Types ===';

SELECT 
  institution_type,
  COUNT(*) as count
FROM public.institutions
GROUP BY institution_type
ORDER BY count DESC;

-- ============================================================
-- SECTION 10: VERIFICATION STATUS BREAKDOWN
-- ============================================================

PRINT '=== SECTION 10: Verification Status ===';

SELECT 
  'institutions' as table_name,
  verification_status,
  COUNT(*) as count
FROM public.institutions
GROUP BY verification_status

UNION ALL

SELECT 
  'courses' as table_name,
  verification_status,
  COUNT(*) as count
FROM public.courses
GROUP BY verification_status

ORDER BY table_name, verification_status;

-- ============================================================
-- SECTION 11: PROVINCE BREAKDOWN
-- ============================================================

PRINT '=== SECTION 11: Institutions by Province ===';

SELECT 
  province,
  COUNT(*) as count
FROM public.institutions
GROUP BY province
ORDER BY count DESC;

-- ============================================================
-- SECTION 12: SAMPLE RECORDS
-- ============================================================

PRINT '=== SECTION 12: Sample Records (First 3) ===';

-- Sample institutions
SELECT * FROM public.institutions LIMIT 3;

-- Sample campuses
SELECT * FROM public.campuses LIMIT 3;

-- Sample courses (if any exist)
SELECT * FROM public.courses LIMIT 3;

-- Sample course requirements (if any exist)
SELECT * FROM public.course_requirements LIMIT 3;

-- ============================================================
-- SECTION 13: RLS FUNCTIONAL TEST (RUN AS SPECIFIC USERS)
-- ============================================================

-- Test 1: Non-admin user should only see active + verified courses
-- Expected: COUNT matches active+verified courses only
/*
BEGIN;
SET LOCAL ROLE authenticator;

-- Sign in as test student
-- Replace with actual test credentials
SELECT auth.signin('test@example.com', 'password');

SELECT 
  'Active + Verified Courses Visible to Student' as test,
  COUNT(*) as count
FROM public.courses
WHERE is_active = true AND verification_status = 'verified';

ROLLBACK;
*/

-- Test 2: Admin user should see all courses
-- Expected: COUNT includes all courses including unverified/inactive
/*
BEGIN;
SET LOCAL ROLE authenticator;

-- Sign in as admin
SELECT auth.signin('admin@example.com', 'password');

SELECT 
  'All Courses Visible to Admin' as test,
  COUNT(*) as count
FROM public.courses;

ROLLBACK;
*/

-- Test 3: Anyone can view active verified institutions
-- Expected: COUNT matches active+verified institutions only
/*
BEGIN;
SET LOCAL ROLE authenticator;

SELECT auth.signin('test@example.com', 'password');

SELECT 
  'Active + Verified Institutions' as test,
  COUNT(*) as count
FROM public.institutions
WHERE is_active = true;

ROLLBACK;
*/

-- ============================================================
-- SECTION 14: DATA INTEGRITY TESTS
-- ============================================================

PRINT '=== SECTION 14: Data Integrity Tests ===';

-- Test 1: Ensure course has institution
SELECT 
  'Courses with Valid Institutions' as test,
  COUNT(*) as count
FROM public.courses c
JOIN public.institutions i ON c.institution_id = i.id;

-- Test 2: Ensure campuses belong to valid institutions
SELECT 
  'Campuses with Valid Institutions' as test,
  COUNT(*) as count
FROM public.campuses c
JOIN public.institutions i ON c.institution_id = i.id;

-- Test 3: Ensure course requirements belong to valid courses
SELECT 
  'Course Requirements with Valid Courses' as test,
  COUNT(*) as count
FROM public.course_requirements cr
JOIN public.courses c ON cr.course_id = c.id;

-- Test 4: Ensure course links belong to valid courses
SELECT 
  'Course Links with Valid Courses' as test,
  COUNT(*) as count
FROM public.course_links cl
JOIN public.courses c ON cl.course_id = c.id;

-- Test 5: Ensure course intakes belong to valid courses
SELECT 
  'Course Intakes with Valid Courses' as test,
  COUNT(*) as count
FROM public.course_intakes ci
JOIN public.courses c ON ci.course_id = c.id;

-- Test 6: Ensure verification history belongs to valid courses
SELECT 
  'Verification History with Valid Courses' as test,
  COUNT(*) as count
FROM public.course_verification_history cvh
JOIN public.courses c ON cvh.course_id = c.id;

-- ============================================================
-- SECTION 15: PERFORMANCE TEST
-- ============================================================

PRINT '=== SECTION 15: Performance Test ===';

-- Test 1: Find courses by province
EXPLAIN ANALYZE
SELECT COUNT(*) FROM public.courses WHERE province = 'Gauteng';

-- Test 2: Find courses by category
EXPLAIN ANALYZE
SELECT COUNT(*) FROM public.courses WHERE course_category = 'Engineering & Technology';

-- Test 3: Find courses by APS (if data exists)
EXPLAIN ANALYZE
SELECT COUNT(*) FROM public.courses WHERE minimum_aps <= 28;

-- Test 4: Find active verified courses
EXPLAIN ANALYZE
SELECT COUNT(*) FROM public.courses WHERE is_active = true AND verification_status = 'verified';

-- ============================================================
-- MIGRATION VERIFICATION SUMMARY
-- ============================================================

PRINT '=== MIGRATION VERIFICATION SUMMARY ===';

SELECT 
  'Tables Created' as check_type,
  CASE WHEN COUNT(*) = 8 THEN 'PASS' ELSE 'FAIL' END as result,
  'Expected 8 new tables' as expected
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
  'institutions', 'campuses', 'courses', 'course_categories',
  'course_requirements', 'course_links', 'course_intakes',
  'course_verification_history'
);

SELECT 
  'Existing Tables Preserved' as check_type,
  CASE WHEN COUNT(*) = 12 THEN 'PASS' ELSE 'FAIL' END as result,
  'Expected 12 existing tables' as expected
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
  'profiles', 'student_subjects', 'applications',
  'funding_opportunities', 'saved_funding', 'cost_plans',
  'academic_goals', 'support_resources', 'pathway_recommendations',
  'saved_pathways', 'pathway_tasks', 'student_experiences'
);

SELECT 
  'Course Categories Seeded' as check_type,
  CASE WHEN COUNT(*) = 13 THEN 'PASS' ELSE 'FAIL' END as result,
  'Expected 13 course categories' as expected
FROM public.course_categories;

-- ============================================================
-- END OF MIGRATION TEST SCRIPT
-- ============================================================
