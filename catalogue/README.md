# Institution and course catalogue

| File | Purpose |
|---|---|
| `institutions.tsv` | Source list of SA institutions. **Edit this**, then run `npm run catalogue:build`. |
| `course-import-template.csv` | Generated. One row per institution with institution columns filled in. Copy a row per course, complete the course columns, and upload it in **Admin → Bulk import**. |
| `../supabase/migrations/20261207130000_seed_sa_institutions.sql` | Generated seed. Adds institutions that do not exist yet; never changes existing rows. |

## Rules for adding courses

1. **Use only the institution's official prospectus or programme page** for the intake year. Put that URL in `prospectus_url` or `course_url`.
2. Copy `minimum_aps` and subject minimums **exactly as published**. If the prospectus does not state a value, leave it blank. Never estimate.
3. Set `academic_year` to the intake year the prospectus covers, and `last_verified_at` to the date you checked it.
4. Leave `verification_status` as `unverified`. An administrator verifies each course in the verification queue, and learners and course matching only see **verified, active** courses.
5. APS rules differ by institution (for example, some exclude Life Orientation and some use their own scoring). Note any special rule in `other_subject_requirements`.

## Order of work (suggested)

1. The 26 public universities: highest learner demand, and the prospectuses are public PDFs.
2. The 50 public TVET colleges: their NC(V) and NATED programme lists are fairly standard.
3. Private institutions and other providers, on request.

Rows marked `under_review` (Educor brands) should not be verified until their DHET registration status has been confirmed.
