# EduPath SA Database Schema

## Overview

EduPath SA uses Supabase PostgreSQL for data storage with Row Level Security (RLS) enabled on user-owned tables.

## Existing Tables (Unchanged)

These tables existed before the course catalogue migration and are **NOT modified**:

| Table | Purpose |
|-------|---------|
| `profiles` | Extended user profiles from auth.users |
| `student_subjects` | Learner's school subjects and marks |
| `applications` | Application tracker with status workflow |
| `funding_opportunities` | Content-managed funding opportunities |
| `saved_funding` | Student bookmarks for funding |
| `cost_plans` | Study budget calculators |
| `academic_goals` | Academic milestones and goals |
| `support_resources` | Content-managed support contacts |
| `pathway_recommendations` | Cached AI pathway recommendations |
| `saved_pathways` | User-saved AI pathway recommendations |
| `pathway_tasks` | Tasks derived from saved pathways |
| `student_experiences` | Community reviews of institutions |

---

## New Course Catalogue Tables (Migration: 20261104112616)

### 1. institutions

Store information about South African educational institutions.

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `institution_name` | text | Official name of the institution (unique) |
| `institution_type` | text | Type classification |
| `official_website` | text | Institution's main website |
| `province` | text | Province where institution is located |
| `city` | text | City of the main campus |
| `physical_address` | text | Physical street address |
| `logo_url` | text | URL to institution logo |
| `general_application_url` | text | Link to general application portal |
| `contact_email` | text | General contact email |
| `contact_number` | text | General contact phone |
| `description` | text | Institutional description |
| `accreditation_information` | text | Accreditation body and status |
| `verification_status` | text | Admin verification status |
| `is_active` | boolean | Whether institution is active |
| `created_at` | timestamptz | Creation timestamp |
| `updated_at` | timestamptz | Last update timestamp |

**Institution Types:**
- `Public University`
- `Private University`
- `Public TVET College`
- `Private College`
- `Private Higher Education Institution`
- `Other recognised education provider`

**Verification Status:**
- `unverified` - Not yet reviewed
- `verified` - Data accuracy confirmed
- `under_review` - Currently being verified
- `rejected` - Data does not meet quality standards

---

### 2. campuses

Campus locations for institutions with multiple locations.

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `institution_id` | uuid | Foreign key to institutions |
| `campus_name` | text | Name of the campus |
| `province` | text | Province where campus is located |
| `city` | text | City of this campus |
| `address` | text | Physical address |
| `is_active` | boolean | Whether campus is active |
| `created_at` | timestamptz | Creation timestamp |
| `updated_at` | timestamptz | Last update timestamp |

**Relationship:** One institution → Many campuses

---

### 3. course_categories

Standardized course category taxonomy (seeded with 13 default categories).

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `category_name` | text | Category name (unique) |
| `description` | text | Category description |
| `is_active` | boolean | Whether category is active |
| `created_at` | timestamptz | Creation timestamp |

**Default Categories:**
- Humanities
- Social Sciences
- Business & Commerce
- Engineering & Technology
- Computer Science & IT
- Health Sciences
- Natural Sciences
- Education
- Law & Legal Studies
- Creative Arts
- Agriculture & Environmental Studies
- Tourism & Hospitality
- Vocational & Technical

---

### 4. courses

Course offerings from South African institutions.

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `institution_id` | uuid | Foreign key to institutions (cascade delete) |
| `campus_id` | uuid | Foreign key to campuses (set null on delete) |
| `course_name` | text | Name of the course (unique per institution) |
| `qualification_type` | text | Type of qualification |
| `faculty` | text | Faculty or school offering the course |
| `department` | text | Department within the faculty |
| `course_category` | text | Foreign key to course_categories |
| `description` | text | Course description |
| `duration_years` | integer | Duration in years (1-10) |
| `study_mode` | text | Full-time, Part-time, Distance, or Blended |
| `minimum_aps` | integer | Minimum Admission Point Score (0-42, nullable) |
| `province` | text | Province where course is offered |
| `is_active` | boolean | Whether course is currently offered |
| `verification_status` | text | Admin verification status |
| `last_verified_at` | timestamptz | When verification was last performed |
| `created_at` | timestamptz | Creation timestamp |
| `updated_at` | timestamptz | Last update timestamp |

**Qualification Types:**
- Certificate, Diploma, Degree (Bachelor), Honours Degree,
- Master's Degree, Doctoral Degree, Short Course, Micro-credential

**Study Modes:**
- Full-time, Part-time, Distance, Blended

**Relationship:** One institution → Many courses

---

### 5. course_requirements

Subject-specific admission requirements for courses.

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `course_id` | uuid | Foreign key to courses (cascade delete) |
| `subject_name` | text | Required subject name |
| `minimum_percentage` | integer | Minimum percentage (0-100, nullable) |
| `is_compulsory` | boolean | Whether the subject is required |
| `accepted_alternatives` | text | Alternative subjects that satisfy requirement |
| `requirement_description` | text | Additional context about the requirement |
| `source_url` | text | Source URL for the requirement |
| `created_at` | timestamptz | Creation timestamp |
| `updated_at` | timestamptz | Last update timestamp |

**Relationship:** One course → Many requirements

---

### 6. course_links

Related links for courses.

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `course_id` | uuid | Foreign key to courses (cascade delete) |
| `link_type` | text | Category of the link |
| `title` | text | Link title/display text |
| `url` | text | The link URL |
| `is_active` | boolean | Whether link is active |
| `display_order` | integer | Order for display (default 0) |
| `created_at` | timestamptz | Creation timestamp |
| `updated_at` | timestamptz | Last update timestamp |

**Link Types:**
- `COURSE_INFORMATION` - General course information
- `APPLICATION` - Application portal link
- `PROSPECTUS` - Course prospectus/download
- `ADMISSION_REQUIREMENTS` - Detailed requirements page
- `FUNDING` - Funding/bursary information
- `CAMPUS_INFORMATION` - Campus-specific info
- `OTHER` - Any other relevant link

**Relationship:** One course → Many links

---

### 7. course_intakes

Academic year intake periods for courses.

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `course_id` | uuid | Foreign key to courses (cascade delete) |
| `academic_year` | integer | The academic year (2024-2040) |
| `opening_date` | date | When applications open |
| `closing_date` | date | Application deadline |
| `application_status` | text | Current application status |
| `notes` | text | Additional notes about intake |
| `created_at` | timestamptz | Creation timestamp |
| `updated_at` | timestamptz | Last update timestamp |

**Application Status:**
- `open` - Applications are open
- `closing_soon` - Deadline approaching
- `closed` - Applications closed
- `pending` - Intake not yet open

**Relationship:** One course → Many intakes

---

### 8. course_verification_history

Audit trail for course verification status changes.

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid | Primary key |
| `course_id` | uuid | Foreign key to courses (cascade delete) |
| `verification_status` | text | Status after change |
| `verified_by` | uuid | Foreign key to profiles (set null on delete) |
| `source_url` | text | Source URL used for verification |
| `verification_notes` | text | Notes from verification process |
| `verified_at` | timestamptz | When verification occurred |

**Relationship:** One course → Many verification records (history)

---

## Security Model

### Row Level Security (RLS)

RLS is enabled on all tables containing user data or sensitive information.

#### Public Course Information
- Any authenticated user can view **active** and **verified** courses
- Anyone can view **active verified** institutions, campuses, and intakes

#### Admin Access
- Users with role `content_admin` or `system_admin` can view all data
- Admins can create, update, and delete institution/course records

#### Profile Protection
- Users can only view their own profile
- Users can only update their own profile (except role field)
- Prevents privilege escalation via direct database update

### RLS Policies

#### institutions
```sql
-- View active institutions (all users)
-- View all institutions (admins only)
-- Manage institutions (admins only)
```

#### courses
```sql
-- View active + verified courses (all users)
-- View all courses (admins only)
-- Manage courses (admins only)
```

#### course_requirements, course_links, course_intakes
```sql
-- View for active + verified courses (all users)
-- View all (admins only)
-- Manage (admins only)
```

#### Verification History
```sql
-- All users can view verification history
-- Immutable audit trail
```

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

## Database Indexes

### Performance Indexes

| Table | Column(s) | Purpose |
|-------|-----------|---------|
| institutions | `lower(institution_name)` | Unique constraint + case-insensitive search |
| campuses | `institution_id` | Campus lookups by institution |
| campuses | `province, city` | Location-based searches |
| courses | `institution_id` | Course lookups by institution |
| courses | `campus_id` | Course lookups by campus |
| courses | `province` | Province-based searches |
| courses | `course_category` | Category-based searches |
| courses | `minimum_aps` | APS filtering (where not null) |
| courses | `is_active, verification_status` | Filter active verified courses |
| course_requirements | `course_id` | Requirement lookups by course |
| course_requirements | `subject_name` | Subject requirement searches |
| course_links | `course_id` | Link lookups by course |
| course_links | `link_type` | Link type filtering |
| course_intakes | `course_id` | Intake lookups by course |
| course_intakes | `academic_year` | Year-based searches |
| course_intakes | `closing_date` | Deadline tracking (where open) |
| course_verification_history | `course_id` | History lookups by course |
| course_verification_history | `verified_by` | Admin activity tracking |
| course_verification_history | `verified_at` | Timeline queries |

### Unique Constraints

| Table | Constraint | Description |
|-------|-----------|-------------|
| institutions | `institutions_name_unique` | Case-insensitive unique name |
| courses | `courses_institution_name_unique` | Course name unique per institution |
| course_intakes | `course_intakes_unique` | One intake per course per year |

---

## Migration Instructions

### 1. Run the Migration

**Option A: Via Supabase Dashboard**
1. Open Supabase Dashboard → SQL Editor
2. Copy and paste the contents of `20261104112616_course_catalogue.sql`
3. Click "Run" to execute

**Option B: Via Supabase CLI**
```bash
npx supabase@latest login
npx supabase@latest link --project-ref your-project-ref
npx supabase@latest db push
```

### 2. Verify the Migration

```sql
-- Verify new tables exist
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
  'institutions', 'campuses', 'courses', 'course_requirements',
  'course_links', 'course_intakes', 'course_verification_history'
)
ORDER BY table_name;

-- Verify default categories were seeded
SELECT * FROM public.course_categories;

-- Verify no existing tables were affected
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
  'profiles', 'student_subjects', 'applications',
  'funding_opportunities', 'saved_pathways'
)
ORDER BY table_name;
```

### 3. Test RLS Policies

```sql
-- Test as non-admin (should see only active verified)
SELECT COUNT(*) FROM public.courses; -- Should show only active+verified

-- Test as admin (should see all)
-- Sign in as admin user, then:
SELECT COUNT(*) FROM public.courses; -- Should show all courses including unverified
```

---

## Data Entry Workflow

### Adding a New Institution

1. **Create institution record**
   ```sql
   INSERT INTO public.institutions (
     institution_name, institution_type, province, city,
     official_website, contact_email, description,
     accreditation_information
   ) VALUES (
     'University of Example', 'Public University', 'Gauteng', 'Johannesburg',
     'https://example.ac.za', 'info@example.ac.za',
     'A leading university in South Africa',
     'Accredited by SAQA'
   );
   ```

2. **Create campuses** (if applicable)
   ```sql
   INSERT INTO public.campuses (
     institution_id, campus_name, province, city, address
   ) VALUES (
     'institution-uuid-here', 'Main Campus', 'Gauteng', 'Johannesburg',
     '123 Example Street'
   );
   ```

3. **Add courses**
   ```sql
   INSERT INTO public.courses (
     institution_id, campus_id, course_name, qualification_type,
     course_category, description, duration_years, study_mode, minimum_aps
   ) VALUES (
     'institution-uuid-here', 'campus-uuid-here',
     'Bachelor of Commerce', 'Degree (Bachelor)',
     'Business & Commerce', 'General business degree',
     3, 'Full-time', 28
   );
   ```

4. **Set admission requirements**
   ```sql
   INSERT INTO public.course_requirements (
     course_id, subject_name, minimum_percentage, is_compulsory
   ) VALUES (
     'course-uuid-here', 'Mathematics', 50, true
   );
   ```

5. **Add intake periods**
   ```sql
   INSERT INTO public.course_intakes (
     course_id, academic_year, opening_date, closing_date, application_status
   ) VALUES (
     'course-uuid-here', 2025, '2024-09-01', '2024-11-30', 'open'
   );
   ```

6. **Verify by Admin**
   ```sql
   UPDATE public.courses
   SET verification_status = 'verified', last_verified_at = NOW()
   WHERE id = 'course-uuid-here';
   ```

---

## Security Considerations

1. **Never expose service-role keys** to the frontend
2. **Admin verification** is required before courses appear to learners
3. **Verification history** is immutable for audit purposes
4. **Institution names** are case-insensitive unique to prevent duplicates
5. **Course names** are unique per institution to prevent confusion

---

## Future Enhancements

- Add course reviews/ratings from students
- Add saved_courses table for learner bookmarks
- Add course_prerequisites table for sequential course dependencies
- Add equivalent courses table for institution transfers
