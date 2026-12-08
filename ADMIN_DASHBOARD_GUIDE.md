# Administrator Dashboard Implementation

## Overview

This document describes the administrator dashboard implementation for EduPath SA, which enables authorized staff to manage institutions, courses, and verify content.

---

## What Was Implemented

### 1. Database Changes

#### Migration Files Created
- `20261104114249_admin_dashboard.sql` - Activity logs, staff management, verification queue
- `20261104114250_update_roles.sql` - Role system updates

#### New Tables
1. **activity_logs** - Audit trail for all admin actions
2. **staff** - Staff member management
3. **verification_queue** - Pending verification requests
4. **bulk_imports** - History of bulk import operations
5. **dashboard_widgets** - Customizable dashboard settings
6. **search_history** - Administrative search history

#### Updated Tables
- **profiles** - Extended role system (learner, admin, staff, content_admin, system_admin)

### 2. Authentication & Authorization

#### Admin Context (`src/context/AdminContext.jsx`)
- Role checking (admin, staff, learner)
- Staff details fetching
- Permission verification

#### Protected Routes
- `/admin/*` - All admin routes require authentication
- Authorization enforced by both frontend and backend

### 3. API Layer (`src/lib/adminApi.js`)

#### Institutions
- `getInstitutions()` - List with filters
- `getInstitutionById()` - Get single institution
- `createInstitution()` - Create new institution
- `updateInstitution()` - Update institution
- `deleteInstitution()` - Delete institution
- `verifyInstitution()` - Verify institution status

#### Courses
- `getCourses()` - List with filters
- `getCourseById()` - Get single course
- `createCourse()` - Create new course
- `updateCourse()` - Update course
- `deleteCourse()` - Delete course
- `archiveCourse()` - Archive/unarchive course
- `verifyCourse()` - Verify course status

#### Requirements, Links, Intakes
- Full CRUD operations for course requirements, links, and intakes

#### Activity Logs
- `getActivityLogs()` - View activity history
- `logActivity()` - Record administrative actions

#### Staff Management
- `getStaff()` - List staff members
- `createStaff()` - Add new staff
- `updateStaff()` - Update staff
- `deleteStaff()` - Remove staff

#### Dashboard Statistics
- `getDashboardStats()` - Comprehensive statistics

### 4. UI Components

#### Admin Layout (`src/components/AdminLayout.jsx`)
- Left sidebar navigation
- Role-based access enforcement
- Professional design matching EduPath SA brand
- Mobile-responsive with sidebar toggle

#### Admin Pages
1. **AdminDashboard** - Overview with statistics and quick actions
2. **AdminInstitutions** - Full institution management
3. **AdminCourses** - Complete course management

### 5. Route Configuration

#### App.jsx Updates
```jsx
// Admin routes
<Route path="/admin/*" element={<AdminLayout />}>
  <Route index element={<AdminDashboard />} />
  <Route path="institutions" element={<AdminInstitutions />} />
  <Route path="courses" element={<AdminCourses />} />
  <!-- Additional routes can be added here -->
</Route>
```

#### Main.jsx Updates
- Added `AdminProvider` to wrap the application

---

## Setup Instructions

### 1. Run Database Migrations

```bash
# Option 1: Via Supabase Dashboard
# Copy and run the contents of:
# - 20261104114249_admin_dashboard.sql
# - 20261104114250_update_roles.sql

# Option 2: Via Supabase CLI
npx supabase@latest login
npx supabase@latest link --project-ref your-project-ref
npx supabase@latest db push
```

### 2. Update User Roles

Admins must update existing user profiles with the new role system:

```sql
-- Update existing users to learner role
UPDATE public.profiles SET role = 'learner' WHERE role = 'student';

-- Grant a role by looking the account up in auth.users
-- (profiles has no email column)
update public.profiles
set role = 'admin'   -- or 'staff'
where id = (
  select id from auth.users
  where email = 'admin@example.org'
);
```

### 3. Create Staff Records

```sql
-- Create staff record for admin user
INSERT INTO public.staff (
  user_id, staff_id, first_name, last_name, email, phone, position, department, role, is_active
) VALUES (
  'admin-user-id-here', 'ADM001', 'System', 'Administrator', 'admin@edupathsa.co.za',
  '+27 12 345 6789', 'System Administrator', 'IT', 'admin', true
);
```

### 4. Test the Implementation

1. **Sign in as admin** → Access `/admin`
2. **View dashboard** → See statistics and quick actions
3. **Manage institutions** → Add, edit, verify institutions
4. **Manage courses** → Add, edit, verify courses
5. **View activity logs** → Check admin action history

---

## Role System

### Roles Overview

| Role | Permissions | Access |
|------|-------------|--------|
| **learner** | View courses, use AI advisor | Public pages + learner features |
| **staff** | View institutions/courses, basic management | Admin portal (limited) |
| **admin** | Full institution/course management | Admin portal (full) |
| **content_admin** | Content management | Admin portal (full) |
| **system_admin** | System-wide access | Admin portal (full) |

### Permission Enforcement

#### Frontend (AdminLayout.jsx)
- Checks `is_staff` before rendering
- Shows access denied page if unauthorized

#### Client helpers (adminApi.js)
- `adminApi.js` runs in the browser, so its role checks are **not** a security boundary. They only give clearer error messages and hide screens.

#### Database (RLS policies and functions) – the security boundary
- All admin tables have RLS enabled
- Admin-only operations are enforced by RLS policies and database functions (for example `consume_ai_quota()`, `ai_usage_today()`)

---

## Dashboard Overview

### Statistics Displayed

1. **Total Institutions** - Count with verification status
2. **Total Courses** - Count with verification status
3. **Pending Verification** - Items awaiting admin review
4. **Staff Members** - Admin/staff count

### Quick Actions

- Manage Institutions
- Add New Course
- Verification Queue
- Generate Reports

### Charts & Visualizations

- Institutions by Type (pie chart style)
- Verification Status breakdown
- Quick action buttons

---

## Institution Management

### Features

- **Search & Filter**
  - By name
  - By type (public/private/TVET)
  - By verification status
  - By province

- **Actions**
  - View details (expanded row)
  - Edit institution
  - Verify/unverify
  - Activate/deactivate
  - Delete (with confirmation)

- **Details Displayed**
  - Contact information
  - Official website
  - Accreditation details
  - Physical address

---

## Course Management

### Features

- **Search & Filter**
  - By course name
  - By institution
  - By qualification type
  - By verification status

- **Actions**
  - View course details
  - Edit course
  - Verify/unverify
  - Archive/unarchive
  - Delete (with confirmation)

- **Details Displayed**
  - Course name and faculty
  - Institution name
  - Qualification type
  - Minimum APS requirement
  - Verification status

---

## Admin Routes Structure

```
/admin/
├── /                    → AdminDashboard
├── /institutions        → AdminInstitutions
├── /institutions/add    → AdminInstitutionForm (implemented)
├── /institutions/:id/edit → AdminInstitutionForm (implemented)
├── /courses             → AdminCourses
├── /courses/add         → AdminCourseForm (implemented: course, requirements, links, intake, matching fields)
├── /courses/:id/edit    → AdminCourseForm (implemented: course, requirements, matching fields)
├── /requirements        → AdminCatalogueTools (implemented)
├── /links               → AdminCatalogueTools (implemented)
├── /intakes             → AdminCatalogueTools (implemented)
├── /verification        → AdminVerificationQueue (implemented: requirement checklist, publish, "Needs re-check")
├── /bulk-import         → AdminBulkImport (implemented)
├── /funding             → AdminFundingManagement (implemented)
├── /learners            → AdminUserManagement (system admin)
├── /reports             → AdminReports (implemented)
├── /staff               → AdminUserManagement (system admin)
└── /settings            → placeholder; AI settings are in the app_settings table (see below)
```

### AI settings

AI caps, switches and matching weights are rows in `public.app_settings` (readable by signed-in users, writable by admins only):

- `ai_limits` – `user_daily`, `global_daily` and `enabled` per action (`explain`, `pathway`, `follow-up`, `course-match`, `funding-status`, `admin-draft`). Set the caps from the limits shown for your key on the AI Studio rate-limit page; the starter values are placeholders. Set an action's `enabled` to `false` to switch it off without a redeploy.
- `match_weights` – `interest` 40, `aps_margin` 25, `province` 15, `qualification` 10, `study_mode` 10 by default.

```sql
update public.app_settings
set value = jsonb_set(value, '{user_daily,explain}', '5'), updated_at = now()
where key = 'ai_limits';
```

Today's usage against the caps is shown on the AI status card on the admin dashboard.

---

## Security Features

### 1. Authentication
- All admin routes require login
- Protected by `ProtectedRoute` wrapper

### 2. Authorization
- Role checks in `AdminContext`
- Client-side checks in `adminApi.js` (convenience only, not a security boundary)
- RLS policies and database functions on all admin tables (the security boundary)

### 3. Audit Trail
- All admin actions logged to `activity_logs`
- Includes user, action, timestamp, and details

### 4. Data Protection
- Learners cannot modify course data
- Staff cannot modify staff records
- Verification requires admin role

---

## Testing the Implementation

### Test Scenarios

1. **Admin Access**
   - Sign in as admin → Access `/admin` → See dashboard
   - Sign in as staff → Access `/admin` → See dashboard (limited)
   - Sign in as learner → Try `/admin` → See access denied

2. **Institution Management**
   - Add new institution → See in list → Verify institution
   - Edit institution → Changes saved → Changes visible
   - Delete institution → Confirmation shown → Deleted

3. **Course Management**
   - Add new course → See in list → Verify course
   - Edit course → Changes saved → Changes visible
   - Archive course → Hidden from public view

4. **Activity Logs**
   - Perform admin action → Check `/admin/reports` → See logged action

---

## Next Steps

### Immediate
- [ ] Deploy database migrations
- [ ] Update user roles
- [ ] Test admin access
- [ ] Test institution management
- [ ] Test course management

### Short Term
- [ ] Implement remaining admin pages:
  - Add Course form
  - Course Requirements management
  - Course Links management
  - Intake Management
  - Verification Queue
  - Bulk Import
  - Staff Management
  - Reports
  - Settings
- [ ] Add search functionality to institution/course lists
- [ ] Implement export functionality for reports
- [ ] Add email notifications for verification status changes

### Long Term
- [ ] Implement role-based permissions (granular)
- [ ] Add multi-factor authentication for admin accounts
- [ ] Implement data import/export templates
- [ ] Add dashboard customization options

---

## Troubleshooting

### Common Issues

#### 1. "Access Restricted" Page Shows
**Cause**: User lacks admin or staff role

**Solution**:
```sql
-- Check current role
select p.role from public.profiles p
join auth.users u on u.id = p.id
where u.email = 'user@example.org';

-- Grant a role by looking the account up in auth.users
-- (profiles has no email column)
update public.profiles
set role = 'admin'   -- or 'staff'
where id = (
  select id from auth.users
  where email = 'admin@example.org'
);
```

#### 2. API Returns 401 Unauthorized
**Cause**: User session expired or invalid

**Solution**:
- Sign out and sign back in
- Check Supabase dashboard → Authentication → Users

#### 3. Database Migration Fails
**Cause**: Table already exists from previous partial run

**Solution**:
- Back up first (`npm run db:backup`) and never drop tables on production.
- Prefer making the migration idempotent (`create table if not exists`, `drop policy if exists` before `create policy`, `add column if not exists`), then preview with `npm run db:preview` and re-run with `npm run db:push`.
- Only on a disposable development database, and only after a backup, remove the half-created objects by hand.

---

## Support Resources

- **Database Schema**: See `supabase/MIGRATION_GUIDE.md`
- **Admin Routes**: See `src/App.jsx`
- **Admin Context**: See `src/context/AdminContext.jsx`
- **Admin API**: See `src/lib/adminApi.js`

---

## Version History

### v1.0 (Current)
- Base admin dashboard
- Institution management
- Course management
- Role system (learner, admin, staff)
- Activity logging
- Dashboard statistics

### Planned Future Versions
- v1.1: Full course management forms
- v1.2: Bulk import functionality
- v1.3: Advanced reporting
- v1.4: Email notifications
- v1.5: Role-based permissions
