# Phathu, don't forget

A practical handoff checklist for keeping EduPath SA safe, accurate, and ready to release. This is a reminder list, not proof that an item has already been completed in a deployed environment.

## Before starting work

- Check `git status --short` and preserve existing local changes. Do not overwrite or discard changes you did not make.
- Use Node.js 22.13 or newer. Run `npm run doctor` to check the local setup without printing secret values.
- Keep `.env` local. Frontend settings may include the public Supabase URL and publishable/anon key (and optional non-secret settings such as `VITE_AI_FUNCTION`); never put Gemini, Resend, service-role, or other server secrets in frontend variables.
- Read [README.md](./README.md) for setup and [PROJECT_DOCUMENTATION.md](./PROJECT_DOCUMENTATION.md) for architecture, routes, and feature boundaries.

## Run the app and connect Supabase

Open PowerShell in the repository folder and install dependencies:

```powershell
npm ci
Copy-Item .env.example .env
```

Edit `.env` and set the Supabase project URL and **publishable/anon key** from Supabase Dashboard → Project Settings → API:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
```

Enable the Email provider in Supabase Authentication. For a new database, follow the schema setup in [README.md](./README.md). For an existing EduPath database, do not rerun `supabase/schema.sql`; check and apply pending migrations using the backup and preview steps in **Before changing Supabase** below.

Start the app:

```powershell
npm run doctor
npm run dev
```

Open the local URL Vite prints (usually `http://localhost:5173`). `npm run dev` also runs the preflight check; if it reports missing Supabase settings, fix `.env` and restart the server.

### How app data gets saved

The app is already connected to Supabase through `src/lib/supabase.js`. When a signed-in learner saves their profile, marks, applications, goals, saved courses, or other supported form data, the app's API modules send those changes to Supabase using the current user's session. Supabase Row Level Security (RLS) decides which records that user may read or change.

To confirm a test save, sign in to the local app, submit a supported form, then check the corresponding table in Supabase Dashboard → Table Editor (for example `profiles`, `student_subjects`, or `applications`). Use a test account and test data. If a save fails, check the browser's visible error, the Supabase project URL/key in `.env`, whether the required migrations ran, and the table's RLS policies.

The browser key is public by design; RLS is essential. Never put a service-role key in `.env` or browser code. Report-card files are processed on the device and are not uploaded to Supabase by the OCR feature. AI requests go through the Supabase Edge Function; provider keys stay in Supabase secrets.

## Keep learner and catalogue information trustworthy

- Only use an institution's official website or prospectus as the source for course requirements, APS values, application links, and deadlines. Do not estimate missing requirements.
- Edit [`catalogue/institutions.tsv`](./catalogue/institutions.tsv), then run `npm run catalogue:build` to regenerate the institution seed and course-import template. Do not edit generated files by hand.
- New catalogue rows should remain unverified until an administrator checks the official source. Learners and course matching depend on active, verified catalogue records.
- Never treat AI advice, an APS estimate, funding status, OCR text, or an application deadline as an official decision. Learners must confirm details with the institution or funder.
- Report-card processing is local, but recognition can be wrong. Always have learners review and correct extracted subjects and marks.
- Before launch, replace the sample landing/discovery content and success-story quotes in [`src/data/discover.js`](./src/data/discover.js) with accurate content and real, consented testimonials.

## Before changing Supabase

- Sign in to the Supabase CLI and link this checkout to the intended project before running database helper commands:

  ```powershell
  npx supabase@latest login
  npx supabase@latest link --project-ref your-project-ref
  ```

- Identify the target project and check its actual migration status with `npm run db:status`.
- Back up production data with `npm run db:backup`, review the dry run with `npm run db:preview`, then apply with `npm run db:push`.
- Apply timestamped migrations in order. Never rerun [`supabase/schema.sql`](./supabase/schema.sql) over an already configured database.
- Verify RLS after schema changes. Test with at least two learner accounts to ensure one learner cannot read or change another learner's private data; test administrator and staff permissions separately.
- Grant roles only through authorized administration or an owner-controlled procedure. Do not use frontend code or profile edits to bypass role controls.
- The current repository includes migrations for course catalogue, role/security, education content, course categories, South African institution seeds, and AI matching/quotas. Confirm which are deployed; their presence locally does not prove they ran remotely.
- After applying the AI matching/quota migration, confirm its per-user and global caps are enabled and set to safe values for the actual Gemini project and model quotas.

## AI and privacy

- Run `npm run ai:setup` to configure the Gemini key and model IDs as Supabase Edge Function secrets and deploy the `ai` function when needed. The key must not be stored in this repository.
- Sign in as an administrator and confirm the AI status card reports the expected models. Exercise a pathway request and inspect the function logs before release.
- Google Gemini Free-tier terms may allow submitted content to be used to improve Google's products. AI requests can include marks, subjects, interests, grade, and province. Use synthetic profiles for demos; review Google's terms, obtain appropriate consent, and meet POPIA obligations before sending identifiable learner information.
- Grounded AI results should display their sources and Google's search suggestions where returned. Check official institution/funder pages yourself.
- `funding-status` exists in the shared AI client and Edge Function, but the Funding Directory currently calls course matching instead. Its handler also references `supabase` without importing it and loads saved-course records without course IDs; correct and test this workflow before presenting it as funding-specific AI.
- `explain-matches` exists in the Edge Function and needs the latest migration, but no frontend client or page calls it yet. Do not describe it as a learner-facing feature until it is wired and tested.
- Keep the previous `claude` function only while it is needed as a rollback path. Remove its deployment and old provider secret only after the Gemini deployment is verified.

## Operations and release

- The deadline reminder function does not schedule itself. Configure the Resend secret and sender domain, set up a protected scheduler using the service-role authorization or dedicated `CRON_SECRET`, then test a controlled reminder run.
- For a web release, build with `npm run build`, deploy `dist/`, configure the public Supabase environment values, set Supabase Auth site/redirect URLs, and smoke-test both `/` and nested routes.
- For Android, run `npm run android:sync`, then build from `android` with `.\gradlew.bat assembleDebug`. Keep signing keys and passwords out of Git.
- Run `npm test` and `npm run build` after code changes. Also test the specific user workflow, role, and device affected by the change.
- Do not edit generated `dist/` or dependency files by hand. Keep generated builds, `.env`, backups, learner records, and signing credentials out of commits.

## Quick links

- [Admin dashboard guide](./ADMIN_DASHBOARD_GUIDE.md)
- [Bulk import guide](./BULK_IMPORT_GUIDE.md)
- [Academic profile guide](./LEARNER_ACADEMIC_PROFILE_GUIDE.md)
- [Supabase migration guide](./supabase/MIGRATION_GUIDE.md)
- [Database schema guide](./supabase/SCHEMA.md)
- [Catalogue data rules](./catalogue/README.md)
