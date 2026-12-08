# EduPath SA Supabase Setup

## Database Migrations

This directory contains SQL migration files that define and update the EduPath SA database schema.

### Migration files

The timestamped files in `migrations/` are the source of truth. They cover learner planning and profile backfills, the institution/course catalogue, roles and administrator workflows, learner matching and tracking, funding, saved courses, educational content, catalogue security, South African institution seeds, and AI matching/quota controls.

Do not rely on a status table copied into documentation: the remote database may differ from this checkout. From the repository root, use `npm run db:status` to compare migration history with the linked project.

### Running Migrations

From the repository root, back up and preview before applying migrations:

```bash
npm run db:status
npm run db:backup
npm run db:preview
npm run db:push
```

For production, review the SQL and target project before pushing. Never run `schema.sql` over an existing database; it is a baseline for new projects only. See the root [README](../README.md) and [project guide](../PROJECT_DOCUMENTATION.md) for setup and release workflows.

## Schema Documentation

### Complete Database Schema

See `SCHEMA.md` for comprehensive documentation including:

- All existing table descriptions
- New course catalogue tables
- RLS policies and security model
- Indexes and constraints
- Migration instructions
- Sample data and workflows

### Quick Reference

#### Existing Tables (Unchanged)
- `profiles` - User profiles
- `student_subjects` - Learner subjects and marks
- `applications` - Application tracker
- `funding_opportunities` - Funding database
- `saved_pathways` - Saved AI recommendations
- `pathway_tasks` - Pathway action items

#### New Course Catalogue Tables
- `institutions` - South African educational institutions
- `campuses` - Institution campus locations
- `courses` - Course offerings
- `course_categories` - Course category taxonomy
- `course_requirements` - Admission requirements
- `course_links` - Course-related links
- `course_intakes` - Academic intake periods
- `course_verification_history` - Verification audit trail

## Edge Functions

### AI function

- `functions/ai/` is the active Gemini function for pathway recommendations, course matching, follow-up answers, and supported funding-status research.
- `functions/claude/` is a previous implementation retained as a rollback option. Remove it only after the Gemini deployment is verified.
- `functions/manage-users/` performs user administration and verifies `system_admin` access server-side.
- `functions/deadline-reminders/` sends reminder email through Resend. It requires server-side secrets and a protected scheduler; deploying the function does not schedule it.

### Deadline Reminders Function
Location: `functions/deadline-reminders/`
Purpose: Send email reminders for upcoming application deadlines

## Database Management

### Adding New Data

See `SCHEMA.md` for detailed data entry workflows including:
- Adding new institutions
- Creating course offerings
- Setting admission requirements
- Managing intakes

### Verification Process

1. Admin creates/edits institution/course data
2. Data is marked as `unverified`
3. Admin reviews and sets `verification_status = 'verified'`
4. Data becomes visible to learners

### Troubleshooting

**Migration fails with "relation already exists"**
- Check the linked database migration status and inspect the existing table before proceeding.
- Do not drop production tables or edit an already-applied migration as a shortcut. Back up the database, identify the schema drift, and add a forward migration if a repair is required.

**RLS policies not working**
- Verify `ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;` was executed
- Check policy definitions in `pg_policies` table

## Sample Data

`20261207130000_seed_sa_institutions.sql` is generated from `catalogue/institutions.tsv`. It adds institution rows only when a matching name is not already present; it does not seed course offerings. The rows are unverified until reviewed by an administrator. Edit the TSV and run `npm run catalogue:build` to regenerate the seed and course-import template. See [`catalogue/README.md`](../catalogue/README.md) for source and verification rules.

## Support

For database issues or questions:
1. Check `SCHEMA.md` for table documentation
2. Review migration files for detailed column descriptions
3. Check Supabase Dashboard → SQL Editor for query examples
