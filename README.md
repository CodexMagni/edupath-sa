# EduPath SA

> **Your marks. Your options. Your future.**
>
> Education and career pathway guidance for South African learners.

EduPath SA is a React application for South African learners to explore study and funding options, track applications, and plan next steps. It uses Supabase for authentication and learner data, Google Gemini for AI guidance and web research, and Capacitor to package the app for Android. This README is intended as a project handoff and setup guide; see [PROJECT_DOCUMENTATION.md](./PROJECT_DOCUMENTATION.md) for the architecture and route map, and [phathu_dont_forget.md](./phathu_dont_forget.md) for launch and maintenance reminders.

## Features

- **AI Pathway Advisor:** Get study suggestions informed by school subjects and marks, indicative APS calculations, interests, preferred province, and intended start year. Recommendations can include profile evidence, potential prerequisite gaps, research links, and alternative routes. Verify requirements with each institution.
- **Course Matcher:** Fixed rules (no AI) check your saved marks against admin-verified courses and label each one **Qualifies**, **Close** or **Not eligible**, with the APS and subject facts behind it. Tap **Why does this fit me?** for a short AI explanation of up to five matches at once; it is cached, and when the daily AI limit is reached you get a no-AI **Quick summary** instead.
- **Local report-card autofill:** Recognises subject names and marks from supported images and PDFs on the device. Files are not sent to Gemini. Review the detected subjects and marks before continuing.
- **Pathway planning:** Save recommendations, compare up to three saved options, and turn suggested next steps into tasks.
- **Application Tracker:** Record university and TVET applications, deadlines, statuses, and document readiness.
- **Funding directory:** Browse bursaries and scholarships and view NSFAS guidance.
- **Study Cost Calculator:** Estimate study expenses and funding gaps.
- **Academic and student support:** Manage academic goals, find learning resources, and browse wellbeing and student-support information.
- **Android navigation:** Mobile navigation drawer, visible Back controls, and Android system Back handling.

## Technology

- React 18, Vite, Tailwind CSS, React Router
- Supabase Auth, PostgreSQL, Row Level Security, and Edge Functions
- Google Gemini API, called from the authenticated Supabase Edge Function (Google Search grounding for research requests)
- Tesseract.js and PDF.js for local report-card text extraction
- Capacitor 8 for Android

## Requirements

- Node.js 22.13+ or 24+
- npm
- A Supabase project
- A Google Gemini API key for AI pathway/course recommendations and follow-up questions
- For Android builds: JDK 21 and Android SDK / Android Studio

## Setup

### 1. Install dependencies

```bash
npm ci
```

### 2. Configure Supabase

1. Create or select a Supabase project.
2. Copy `.env.example` to `.env`.
3. Set the project's URL and **publishable (anon) key**:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
   ```

   Find these in the Supabase dashboard under **Project Settings → API**.
4. In **Authentication → Providers → Email**, enable email sign-in.
5. Apply the database schema and migrations:

   - For a new project, run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor. It creates the core learner tables. Then apply the incremental catalogue, admin, matching, funding, saved-course, and security migrations below.
   - For an existing EduPath project, back up the database first and apply all pending migrations in timestamp order. Do not run the full schema over an already configured database. Install/link the Supabase CLI and run:

     ```bash
     npx supabase@latest login
     npx supabase@latest link --project-ref your-project-ref
     npx supabase@latest db push
     ```

     Review the SQL changes before applying them to a production database. The migrations cover the course catalogue, administrator roles, learner matching/tracking, funding and planning, saved courses, profile role protection, and compatibility columns. See [`supabase/MIGRATION_GUIDE.md`](./supabase/MIGRATION_GUIDE.md) for migration notes and verification guidance.

The app uses the publishable/anon key in the browser; Row Level Security should remain enabled for learner-owned data. **Never put a Supabase service-role/secret key in `.env`, the web app, or the Android app.**

To grant the first administrator, use the Supabase SQL Editor as the project owner after creating that user's account. Replace the email with the exact administrator account:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where email = 'admin@example.org'
);
```

Role changes are protected by a database trigger; an ordinary learner cannot grant themselves staff or administrator access through the app.

### 3. Set up Google Gemini (guided)

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/api-keys). Choose the Gemini API **Free tier** for a small development/demo project if available for your account and selected models. Free-tier usage has model-specific quotas; check the current limits in [Google AI Studio](https://aistudio.google.com/rate-limit?timeRange=last-28-days). A free key is not unlimited, and availability can change.
2. From the repository folder, start the guided setup:

   ```bash
   npm run ai:setup
   ```

   The setup prompts for the Supabase project if it is not linked, masks the key as you enter it, checks the key and available model IDs, sends a small test request, saves the key/model selections as Supabase Edge Function secrets, and offers to deploy the `ai` function. It does not write the key into the project. Run it again to replace the key or change models.
3. Sign in as an admin. The dashboard's **AI status** card should say **AI connected**.

**Free-tier privacy warning:** Google's Gemini API pricing documentation says Free-tier content may be used to improve Google's products. EduPath's AI features send learner profile details such as subjects and marks, interests, grade, and province to Gemini; report-card files themselves remain on-device. Use synthetic test profiles for a free-tier demo, and do not send identifiable or sensitive learner information unless you have reviewed Google's terms, obtained appropriate consent, and met your privacy obligations (including POPIA). See [Gemini API pricing and data use](https://ai.google.dev/gemini-api/docs/pricing) and [Gemini API terms](https://ai.google.dev/gemini-api/terms).

Google Search grounding has its own model and usage-tier availability. The setup script's small test confirms basic text generation only; it does not test grounded research. Check [Google Search grounding requirements](https://ai.google.dev/gemini-api/docs/google-search) and your AI Studio limits before relying on research or funding-status features with a free key.

Never add the Gemini key to `.env`, a `VITE_` variable, React code, or Android assets. Store it only as a Supabase Edge Function secret. Changing a secret takes effect without rebuilding the web or Android app.

The `ai` function requires a signed-in user. Learner-facing actions use the fast model without Google Search: `pathway` (built from `match_courses()` and catalogue data; the AI writes only a short overview), `explain-matches` and `follow-up`. Grounded actions are admin-only: `pathway-research` (Pathway Advisor admin panel) and `funding-status` (the **Check now** button in Admin → Funding). Learners see funding status worked out in SQL from opening and closing dates, with each record's last-checked date. Report-card files are processed on the device and are never sent to Gemini. Google's grounding terms require showing the returned Google Search suggestions, which both admin tools do.

**Rollback:** the previous `claude` function stays deployed. Setting `VITE_AI_FUNCTION=claude` in the web host's environment and rebuilding switches back. Once Gemini has been verified in production, delete the `claude` function and the `ANTHROPIC_API_KEY` secret from the Supabase Dashboard.

### 4. Run the website locally

```bash
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). To create a production web build:

```bash
npm run build
npm run preview
```

Deploy the generated `dist/` directory to a static web host. Deploying the website is a separate step from building the Android app.

## Administrator guide

1. Sign in with an administrator account. The admin portal is at `/admin`; administrator access is determined by the Supabase profile role, not by a client-side setting.
2. Create institutions and official institution/application URLs under **Institutions**.
3. Add campus locations under **Campuses**.
4. Add courses under **Course Catalogue → Add Course** (`/admin/courses/add`, edit at `/admin/courses/:id/edit`). Include the minimum APS, subject requirements one per line (`Mathematics: 60`; write `Mathematics or Mathematical Literacy: 50` only where the official page accepts either), the official course and application links, the intake year, and the matching fields: field-of-study tags, a plain-language summary, career outcomes, study mode and the date you last checked the official page. Learners read the summary directly, with no AI call.
5. New and imported courses are unverified and inactive. In **Verification Queue** (`/admin/verification`), open the official page, tick the APS and each requirement, and choose **Verify and publish**. Only active, verified courses reach the Course Matcher. The **Needs re-check** tab lists published courses not checked in 12 months or whose intakes have all closed.
6. Use **Bulk Import** to upload an `.xlsx`, `.xls`, or `.csv` workbook. Start from the downloadable template, keep its column headers, check validation/duplicate results, and confirm the import. Imports are limited to 10 MB and 5,000 course rows; imported catalogue entries remain inactive and unverified until reviewed.

The admin portal includes institution and campus forms, course details and editing, requirements/links/intakes, verification, bulk import, funding management, content review, reports, and user management. `/admin/users`, `/admin/roles`, `/admin/learners`, and `/admin/staff` use the shared system-admin user-management screen; `/admin/settings` is a placeholder. Check the route access table in [PROJECT_DOCUMENTATION.md](./PROJECT_DOCUMENTATION.md), and test individual actions with the intended role and Supabase policies before relying on them in production.

## Learner guide

1. Register and verify your email if the Supabase project requires email confirmation.
2. Complete **Academic Profile**, including grade, province, intended study year, interests, and subjects/marks. You can enter marks manually or use report-card autofill, then review and correct extracted results.
3. APS is indicative only; institutions use different subject and point rules. Check each institution's current admission page.
4. Browse the course catalogue or use **Course Matcher**. Matching is done by fixed rules against active, verified catalogue courses, using your saved marks and the interests and preferences in your Academic Profile. **Why does this fit me?** asks the AI for a short explanation of the facts; it never adds courses, requirements, fees or links. A **Quick summary** label means the explanation was written from the facts without AI.
5. Review a course's official details, save/compare courses, and use **Apply Now** only where an official application link is present. Verify deadlines and portal details with the institution.
6. Track applications, explore verified funding, estimate study costs, and create academic goals/tasks.

AI requires the deployed `ai` Edge Function and the Gemini key/model secrets configured by `npm run ai:setup`.

**AI limits.** Each AI action has a per-learner daily cap, a global daily cap and an on/off switch in the `app_settings` row `ai_limits` (migration `20261207140000_ai_explanations_and_quota.sql`). The starter numbers are placeholders: set them from the limits shown for your key on the AI Studio rate-limit page. Counts reset at 00:00 UTC (02:00 SAST). Admins see today's usage on the AI status card. Matching itself never uses AI, so it keeps working when the caps are reached or no key is set. The app reports provider errors rather than presenting fabricated results. AI and OCR output are advisory; confirm important information with official sources.

## Netlify deployment

1. Connect the repository to Netlify and set the build command to `npm run build` and publish directory to `dist`.
2. In **Site configuration → Environment variables**, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for the deploy contexts you use. These are compiled into the public frontend; use only the Supabase publishable/anon key.
3. Do not configure Gemini, service-role, or database secrets as `VITE_` variables. Gemini secrets belong in Supabase Edge Function secrets; use `VITE_AI_FUNCTION=claude` only if you intentionally roll back to the previous function.
4. The [`public/_redirects`](./public/_redirects) file forwards SPA routes to `index.html`; the production build copies it to `dist/_redirects`.
5. Deploy and smoke-test `/`, `/login`, and a nested route (for example `/courses`) after publishing. Configure the production site's URL in Supabase Auth **URL Configuration** and allow the deployed origin in relevant provider/CORS settings.

To build locally:

```bash
npm ci
npm run build
```

The checked-in environment template is [`.env.example`](./.env.example). If `npm ci` is unavailable because the lockfile needs dependency changes, use `npm install` and review any lockfile diff before committing it.

## Report-card autofill

The uploader accepts JPG, PNG, WEBP, and PDF files up to 5 MB. It uses PDF.js to read selectable PDF text and Tesseract.js for local OCR, including scanned images and scanned PDF pages. The English OCR model and runtime are bundled with the app; report files are not sent to Gemini.

Autofill is best-effort. Clear, well-lit scans with full subject names and visible marks work best. The recogniser supports common South African subject labels and some abbreviations; it may not recognise every school’s layout, language, or grading format. Check and correct every result before using it. If recognition fails, enter the marks manually.

Run the report-card parser checks with:

```bash
node --test src/lib/reportCardParser.test.js
```

## Build the Android APK

The Android project is already included in `android/`; you do not need to run `npx cap add android` again.

1. Install JDK 21 and Android SDK / Android Studio.
2. Configure `.env` with the Supabase URL and publishable key, then build and sync the website into Capacitor:

   ```bash
   npm run android:sync
   ```

3. Build a debug APK using the Gradle wrapper:

   ```powershell
   cd android
   .\gradlew.bat assembleDebug
   ```

   On macOS or Linux, run `./gradlew assembleDebug` from the `android/` directory.
4. Find the debug APK at `android/app/build/outputs/apk/debug/app-debug.apk`. Transfer it to an Android device and install it for testing.

Alternatively, open the project in Android Studio:

```bash
npm run android:open
```

For distribution, create a signed release build in Android Studio using **Build → Generate Signed Bundle / APK**. Do not commit signing keys or passwords.

## Security and data

- `.env`, local Supabase CLI state, Android build output, and signing keys are ignored by Git.
- Gemini credentials belong in Supabase Edge Function secrets, never in the browser or Android package.
- Learner records and saved planning data should be protected by the database's Row Level Security policies.
- Gemini guidance and extracted marks may be incomplete or incorrect. Confirm admission, programme, and funding information with official institutions and funders.

## Project structure

```text
src/
├── components/
│   ├── Layout.jsx
│   ├── Sidebar.jsx
│   └── SubjectUploader.jsx
├── context/
│   └── AuthContext.jsx
├── lib/
│   ├── aps.js
│   ├── ai.js
│   ├── reportCardOcr.js
│   ├── reportCardParser.js
│   └── supabase.js
└── pages/
    ├── ApplicationTracker.jsx
    ├── ApsCalculator.jsx
    ├── Dashboard.jsx
    ├── Landing.jsx
    ├── Login.jsx
    └── PathwayAdvisor.jsx

android/                       # Capacitor Android project
supabase/
├── functions/ai/              # Active authenticated Gemini Edge Function
├── functions/claude/          # Previous function retained for rollback
├── migrations/                # Incremental database migrations
├── schema.sql                 # Core learner schema for new Supabase projects
└── MIGRATION_GUIDE.md         # Migration and verification notes
```

The active frontend calls `ai` by default. The `claude` function is only a temporary rollback option.

---

*Built for South African learners · DataFyre AI, Data Engineering & Software Solutions*
Phathutshedzo