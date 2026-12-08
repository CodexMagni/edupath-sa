# Database Migration Guide

## Overview

This migration adds a comprehensive course catalogue system to EduPath SA without modifying any existing learner data.

---

## Migration Files

| File | Priority | Description |
|------|----------|-------------|
| `20261104112616_course_catalogue.sql` | **RUN FIRST** | Main schema and RLS policies |
| `20261104112618_seed_sample_institutions.sql` | Recommended | Sample data (20+ institutions) |
| `20261104112617_course_catalogue_rls_verify.sql` | Optional | RLS verification queries |

---

## Quick Start

### 1. Back Up Your Database

```bash
# Via Supabase Dashboard
Dashboard → Settings → Database → Backup & Restore → Create Backup

# Or via Supabase CLI
npx supabase@latest db dump --file backup.sql
```

### 2. Run the Main Schema Migration

**Option A: Via Supabase Dashboard**

1. Open Dashboard → SQL Editor
2. Copy and paste the contents of `20261104112616_course_catalogue.sql`
3. Click **Run**
4. Verify no errors appear

**Option B: Via Supabase CLI**

```bash
npx supabase@latest login
npx supabase@latest link --project-ref your-project-ref
npx supabase@latest db push --schema public
```

### 3. Verify the Migration

Run the test script:

```sql
-- Copy and run the contents of test_migration.sql in SQL Editor
-- Look for PASS results in the summary section
```

### 4. Optional: Seed Sample Data

```sql
-- Copy and run the contents of seed_sample_institutions.sql
-- This populates 20+ institutions and their campuses
```

---

## What Was Created

### 8 New Tables

1. **institutions** - South African educational institutions
2. **campuses** - Institution campus locations (one-to-many)
3. **courses** - Course offerings (linked to institutions)
4. **course_categories** - Standardized course categories (seeded)
5. **course_requirements** - Subject-specific admission requirements
6. **course_links** - Related links (application, prospectus, etc.)
7. **course_intakes** - Academic intake periods
8. **course_verification_history** - Audit trail for verifications

### RLS Policies

| Table | View Access | Manage Access |
|-------|-------------|---------------|
| institutions | Active + verified | Admins only |
| campuses | Active | Admins only |
| courses | Active + verified | Admins only |
| course_requirements | Active + verified courses | Admins only |
| course_links | Active + verified courses | Admins only |
| course_intakes | Active + verified courses | Admins only |
| course_verification_history | All users (read-only) | N/A |

### Indexes

- 15+ performance indexes on frequently queried columns
- Unique constraints to prevent duplicates
- Foreign key relationships with cascade rules

### Triggers

- Auto-updating timestamps (`updated_at`) for all tables

---

## What Was Preserved

### Existing Tables (Unchanged)

All 12 existing tables remain **fully functional**:

- `profiles` - User profiles
- `student_subjects` - Learner subjects and marks
- `applications` - Application tracker
- `funding_opportunities` - Funding database
- `saved_funding` - Student bookmarks
- `cost_plans` - Budget calculators
- `academic_goals` - Milestones
- `support_resources` - Support contacts
- `pathway_recommendations` - Cached AI results
- `saved_pathways` - Saved recommendations
- `pathway_tasks` - Action items
- `student_experiences` - Community reviews

---

## Security Model

### User Roles

| Role | Permissions |
|------|-------------|
| `student` | View active + verified courses only |
| `content_admin` | Manage institutions/courses |
| `system_admin` | Full system access |
| `support_adviser` | View data (no manage) |

### Protection Against

- **Privilege escalation**: Users cannot set their own role to admin
- **Data modification**: Learners cannot modify official course requirements
- **Unauthorized deletion**: Foreign keys use cascade with proper restrictions
- **Duplicate entries**: Unique constraints on institution names, course names

---

## Data Entry Workflow

### Adding a New Institution

1. **Admin signs in** with `content_admin` or `system_admin` role
2. **Create institution record**
3. **Add campuses** (if applicable)
4. **Create course offerings**
5. **Set admission requirements**
6. **Add intake periods**
7. **Submit for verification**
8. **Admin verifies** the data
9. **Course becomes visible** to learners

### Example SQL

```sql
-- 1. Create institution
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, description
) VALUES (
  'New University', 'Public University', 'Gauteng', 'Johannesburg',
  'https://newuniversity.ac.za', 'info@newuniversity.ac.za',
  'A new university in Johannesburg'
);

-- 2. Add campus
INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES (
  'institution-uuid-here', 'Main Campus', 'Gauteng', 'Johannesburg',
  '123 University Road, Johannesburg'
);

-- 3. Create course
INSERT INTO public.courses (
  institution_id, campus_id, course_name, qualification_type,
  course_category, duration_years, minimum_aps
) VALUES (
  'institution-uuid-here', 'campus-uuid-here',
  'Bachelor of Commerce', 'Degree (Bachelor)',
  'Business & Commerce', 3, 28
);

-- 4. Set requirements
INSERT INTO public.course_requirements (
  course_id, subject_name, minimum_percentage, is_compulsory
) VALUES (
  'course-uuid-here', 'Mathematics', 50, true
);

-- 5. Add intake
INSERT INTO public.course_intakes (
  course_id, academic_year, opening_date, closing_date
) VALUES (
  'course-uuid-here', 2025, '2024-09-01', '2024-11-30'
);

-- 6. Verify (admin only)
UPDATE public.courses
SET verification_status = 'verified', last_verified_at = NOW()
WHERE id = 'course-uuid-here';
```

---

## Troubleshooting

### Common Issues

#### 1. "relation already exists" Error

**Cause**: Migration was partially run before

**Solution**:
```sql
-- Drop the table if it's empty and start fresh
DROP TABLE IF EXISTS public.institutions CASCADE;

-- Or manually create if it exists with data
-- (Skip the table creation section in the migration)
```

#### 2. RLS Not Working

**Cause**: RLS not enabled on table

**Solution**:
```sql
ALTER TABLE public.table_name ENABLE ROW LEVEL SECURITY;

-- Then verify policies exist
SELECT * FROM pg_policies WHERE tablename = 'table_name';
```

#### 3. Index Not Being Used

**Cause**: Query doesn't match index pattern

**Solution**:
```sql
-- Check if index exists
SELECT indexname FROM pg_indexes WHERE tablename = 'table_name';

-- Force index usage (if needed)
SET enable_seqscan = off;
EXPLAIN ANALYZE SELECT * FROM table_name WHERE indexed_column = 'value';
SET enable_seqscan = on;
```

### Verification Checklist

- [ ] All 8 new tables created
- [ ] RLS policies applied (check `pg_policies`)
- [ ] Indexes created (check `pg_indexes`)
- [ ] Triggers created (check `information_schema.triggers`)
- [ ] Foreign keys working (test INSERT with valid/invalid IDs)
- [ ] Course categories seeded (13 categories)
- [ ] Test user can view active courses
- [ ] Admin user can view all courses
- [ ] Existing tables still working

---

## Course matching and AI quota (migration `20261207140000_ai_explanations_and_quota.sql`)

| Object | Purpose | Access |
|---|---|---|
| `courses.field_tags text[]`, `summary_plain text`, `career_outcomes text[]` (with existing `study_mode`, `last_verified_at`) | Data the matcher and explanations use | Existing course policies |
| `course_match_explanations` (user_id, course_id, input_hash, prompt_version, model, explanation jsonb, created_at) | Cache of course-fit explanations; unique per learner, course, input hash and prompt version | Learner reads and inserts own rows only |
| `ai_quota_usage` (user_id, day, action, count; PK on the first three) | Per-learner daily AI counts | No direct access; changed only by `consume_ai_quota()` |
| `app_settings` (key, value jsonb) | `ai_limits` (caps and on/off per action), `match_weights` | Read by signed-in users; written by admins |
| `match_courses(course_ids uuid[] default null)` | Rules-based matching: Qualifies / Close / Not eligible, score, APS and subject facts. Only active, verified courses | `security invoker` (RLS applies) |
| `consume_ai_quota(p_action text) returns boolean` | Adds 1 to today's count if under the learner cap, the global cap and the switch | `security definer`, uses `auth.uid()` |
| `ai_usage_today() returns jsonb` | Today's usage and caps for the admin AI status card; `null` for non-admins | `security definer` |
| Policy "Admins can insert verification history" | Lets the Verification Queue record each publish / re-check | Admins, `verified_by = auth.uid()` |

`current_date` follows the database time zone (UTC on Supabase), so daily counts reset at 02:00 SAST.

Apply it like any migration: `npm run db:backup`, `npm run db:preview`, then `npm run db:push`. It only adds columns, tables, functions and policies.

## Rollback Plan

### If You Need to Roll Back

```sql
-- Step 1: Drop all new tables
DROP TABLE IF EXISTS public.course_verification_history CASCADE;
DROP TABLE IF EXISTS public.course_intakes CASCADE;
DROP TABLE IF EXISTS public.course_links CASCADE;
DROP TABLE IF EXISTS public.course_requirements CASCADE;
DROP TABLE IF EXISTS public.courses CASCADE;
DROP TABLE IF EXISTS public.campuses CASCADE;
DROP TABLE IF EXISTS public.institutions CASCADE;
DROP TABLE IF EXISTS public.course_categories CASCADE;

-- Step 2: Verify rollback
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
  'institutions', 'campuses', 'courses', 'course_categories',
  'course_requirements', 'course_links', 'course_intakes',
  'course_verification_history'
);
-- Should return 0 rows

-- Step 3: Restore from backup if needed
npx supabase@latest db restore --file backup.sql
```

---

## Post-Migration Tasks

### Immediate

1. ✅ Verify all tables exist
2. ✅ Check RLS policies
3. ✅ Test with test users
4. ✅ Back up database

### Short Term

1. [ ] Add more institutions (beyond seed data)
2. [ ] Populate course offerings
3. [ ] Set up admin team for verification workflow
4. [ ] Document institutional data entry process

### Long Term

1. [ ] Add course reviews/ratings from students
2. [ ] Implement saved_courses for learner bookmarks
3. [ ] Add equivalent courses for institution transfers
4. [ ] Create admin UI for course management

---

## Support Resources

- **Schema Documentation**: `SCHEMA.md`
- **Test Script**: `test_migration.sql`
- **Sample Data**: `seed_sample_institutions.sql`
- **Main Migration**: `20261104112616_course_catalogue.sql`

---

## Questions?

For questions about this migration:
1. Review `SCHEMA.md` for detailed table documentation
2. Check `test_migration.sql` for example queries
3. Contact the development team
