# EduPath SA — Project and Operations Guide

## 1. What the project is

EduPath SA is a South African education-planning web application, with an Android package built from the same web app. It helps learners explore post-school study routes, compare institution courses with their marks, track applications and funding, and plan academic next steps. It is an advisory tool: learners must confirm admission rules, dates, fees, and funding decisions with the relevant institution or funder.

The project combines:

- **React 18, Vite, Tailwind CSS, and React Router** for the user interface.
- **Supabase Auth and Postgres** for accounts, learner data, catalogue records, and row-level access policies.
- **Supabase Edge Functions** for authenticated server-side tasks.
- **Google Gemini** for AI guidance, with Grounding with Google Search for research that depends on current information.
- **Tesseract.js and PDF.js** for report-card text extraction on the device.
- **Capacitor 8** to package the web application for Android.

The web project is a Vite single-page application. The mobile app is not a separate native implementation: Capacitor embeds the built web assets and provides Android integrations.

## 2. Main user capabilities

### Learners

- Register, sign in, and manage an academic profile.
- Record school subjects and marks; view indicative APS calculations.
- Upload a report-card image or PDF to prefill marks, then review and correct the results.
- Get a study pathway built from rule-based course matches (`match_courses()`) and catalogue data, with a short AI overview.
- Browse institutions and courses; compare course requirements against learner marks.
- Save courses and pathways, compare saved choices, and create next-step tasks.
- Track applications, deadlines, status, and document readiness.
- Browse and save funding opportunities, filter by provider/field/province/qualification, and review listed deadlines.
- Estimate study costs and funding gaps.
- Use academic goals, learning resources, wellbeing information, community, and event pages.

### Administrators and staff

- Manage institution, campus, and course catalogue records.
- Add and edit admission requirements, course links, and intake details.
- Import catalogue data from Excel or CSV using a preview, validation, duplicate-review, and results workflow. See [BULK_IMPORT_GUIDE.md](./BULK_IMPORT_GUIDE.md).
- Review and verify catalogue content before it is exposed to learners.
- Manage funding records, review educational content, and view reports where permitted.
- A `system_admin` can invite users, change roles, and suspend or activate accounts through the `manage-users` Edge Function.

### Routes and role access

Routes are declared in `src/App.jsx`. Route guards provide a first access check; Supabase RLS and Edge Function authorization remain the security boundary.

| Area | Routes | Access |
|---|---|---|
| Public | `/`, `/explore`, `/login`, `/register` | Everyone; login and registration redirect signed-in users to their role dashboard |
| Learner app | `/dashboard`, `/pathway`, `/applications`, `/funding`, `/costs`, `/wellness`, `/academic`, `/aps`, `/academic-profile`, `/aps-improved`, `/community`, `/events`, `/profile`, `/institutions`, `/institutions/:id`, `/courses`, `/courses/:id`, `/course-matcher`, `/saved-courses` | Signed-in `student` and `content_admin` |
| Content tools | `/content`, `/content/items` | `content_admin` |
| Admin catalogue | `/admin`, `/admin/institutions`, `/admin/courses`, `/admin/courses/:id` | Signed-in `admin`, `system_admin`, and `staff`, with narrower role checks on individual routes |
| Admin management | `/admin/institutions/add`, `/admin/institutions/:id/edit`, `/admin/campuses`, `/admin/courses/add`, `/admin/courses/:id/edit`, `/admin/requirements`, `/admin/links`, `/admin/intakes`, `/admin/verification`, `/admin/content-review`, `/admin/bulk-import`, `/admin/funding`, `/admin/reports` | `admin` and `system_admin`; some list/detail screens also allow `staff` |
| User and system administration | `/admin/users`, `/admin/roles`, `/admin/learners`, `/admin/staff`, `/admin/settings` | `system_admin`; the first four use the shared user-management screen, while settings is currently a placeholder |

`/aps-improved` is an additional route and is not the same screen as `/aps`. Admin route presence does not guarantee every workflow has been verified against a live Supabase project; test each action with its intended role before launch.

## 3. Architecture and data flow

```text
Browser / Android WebView
  React pages and components
       |
       +-- Supabase JS client ------> Supabase Auth and Postgres (RLS)
       |
       +-- Supabase Edge Function `ai` --> Google Gemini API
                                           Google Search grounding (admin-only actions)

Report-card file --> PDF.js / Tesseract.js in the client --> learner reviews marks
```

### Authentication and database

1. The user signs in through Supabase Auth.
2. The app loads the user's profile and role.
3. Protected React routes gate pages for signed-in users and relevant roles.
4. Database requests use the user's Supabase session. Postgres Row Level Security (RLS) policies are the data-access boundary; hiding a page in React is not a substitute for RLS.
5. Administrative role assignments and catalogue verification are controlled by database rules and administrative workflows, not by a client-side preference.

### AI request lifecycle

1. A page calls the shared functions in `src/lib/ai.js`.
2. The Supabase client invokes the `ai` Edge Function with an action and payload.
3. The Edge Function checks the bearer token against Supabase Auth, validates input and limits, and uses the caller's authorization when it reads protected catalogue rows.
4. It sends the request to Gemini through Google's official Gen AI SDK using the server-side `GEMINI_API_KEY`. Only the admin-only `pathway-research` and `funding-status` actions use the research model with Google Search grounding; every learner-facing action (`pathway`, `explain-matches`, `follow-up`) uses the fast model without search. Each call has an output-token cap, a 100-second timeout, and one retry for rate limits or server errors only. Every call logs model, latency, and token usage to the function logs. Grounded answers return source URLs, titles, and a research date, plus Google's search suggestions, which Google's terms require the app to display.
5. Before a generating call, the function calls `consume_ai_quota(action)`, which enforces the per-learner and global daily caps and the per-action switch in `app_settings.ai_limits`.
6. The function parses and validates expected JSON, filters results against the verified database records, and returns a response to the page.

Course matching itself is not an AI request: the Course Matcher saves the learner's marks and calls the `match_courses()` database function (security invoker, so RLS applies), which returns Qualifies / Close / Not eligible, a 0–100 score and the APS and subject facts. Weights live in `app_settings.match_weights`.

Supported AI actions include:

- `pathway`: runs `match_courses()` for the caller, groups the top Qualifies/Close courses by field, and adds catalogue data (career outcomes, course links), rule-based gaps, next steps and alternative routes. The fast model (no Google Search) writes only a 3–4 sentence overview from those facts; when the quota is used up or the AI fails, a rule-based summary is shown (`summary_source: "rules"`). The learner's marks must be saved first.
- `pathway-research` (admins only): the former grounded pathway research with the research model and Google Search. Returns sources and Google's search suggestions, which the Pathway Advisor's admin panel displays.
- `explain-matches`: takes 1–5 unique course IDs, recomputes the facts with `match_courses()` under the caller's session, drops Not eligible courses, returns cached rows from `course_match_explanations`, and asks the fast model (JSON schema, no Google Search, temperature 0.3) only for the rest. Output with an unknown course ID, a missing field or a URL is dropped. Courses without a valid answer are returned in `fallback_course_ids`, and the page shows a no-AI **Quick summary** (`src/lib/matchSummary.js`). Called from the Course Matcher's **Why does this fit me?** button through `explainMatches()` in `src/lib/ai.js`.
- `funding-status` (admins only): takes 1–10 funding record IDs, checks them with Google Search, and saves `last_checked_at` and `last_check_result` on each record. Called from the **Check now** button in Admin → Funding, which shows the sources and Google's search suggestions. The admin applies a suggested closing date with **Use this date**.
- `follow-up`: a short answer using the previous pathway context.
- `health`: confirms sign-in, the key, and that both configured model IDs exist, without generating text. Use `checkAiHealth()` from `src/lib/ai.js` for smoke tests.

When the latest AI matching/quota migration is applied, the Edge Function uses database-backed per-user and global daily action limits. Without that migration, it logs that `consume_ai_quota()` is missing and continues existing AI actions without those limits. Configure `app_settings.ai_limits` using the active provider quota rather than treating the migration's starter values as guaranteed safe limits.

Learners see funding status without AI: the `application_status()` computed field (migration `20261207150000_funding_status_and_admin_ai.sql`) returns open, closing soon (within 14 days), closed, not open yet or unknown from the opening and closing dates, and the Funding Directory shows each record's last-checked date. Its **Funding for your fields** filter matches funding study fields against the learner's profile, also without AI.

The `course-match` action and `getCourseRecommendations()` have been removed; the same migration drops `course-match` from `app_settings.ai_limits` and adds `pathway-research`.

**Troubleshooting: "Quick summary" shown instead of "AI explanation".** The learner reached their daily `explain` cap, the global cap was reached, `explain` is switched off in `app_settings.ai_limits`, no Gemini key or fast model is configured, or the model's answer failed validation. Check the AI status card and the `ai_usage` lines in the function logs (`cache_hits`, `cache_misses`, `ai_calls`).

If Gemini or the configured key is unavailable, the request returns a clear error and non-AI features should keep working. Invalid or empty model responses become errors. AI results are suggestions, not official admission or funding decisions.

### Report-card autofill lifecycle

1. The browser reads selectable text from supported PDFs using PDF.js.
2. If text recognition is needed, Tesseract.js runs OCR locally with the bundled English model.
3. The app maps recognized content to likely subjects and marks.
4. The learner reviews and edits the values before saving or using them.

Report-card documents are not uploaded to Gemini by this feature. Recognition is best-effort; do not rely on unreviewed OCR.

## 4. Data areas

The baseline schema is in `supabase/schema.sql`; incremental changes are in `supabase/migrations/`. Broad data groups include:

- **Identity and academic profile:** profiles, student subjects, and learner experiences.
- **Planning:** saved pathways, pathway tasks, academic goals, and saved courses.
- **Applications and funding:** applications, application activity, funding opportunities, saved funding, and cost plans.
- **Institution catalogue:** institutions, campuses, categories, courses, course requirements, links, intake periods, and verification history.
- **Administration and content:** role/permission data, staff assignments, activity logs, verification queue, import records, educational content, and supporting dashboard data.
- **AI limits and matching:** `app_settings`, `ai_quota_usage`, and cached `course_match_explanations`, plus the security-invoker `match_courses()` database function for rule-based matching. These are added by the latest AI matching/quota migration.

Apply migrations in timestamp order to an established project. Back up production data and review SQL before applying changes. Do not rerun the full baseline schema over an already configured database. Use `npm run db:status` to compare local migration files with the linked database and `npm run db:preview` before applying changes. The migration guide and schema reference provide background, but the timestamped migration files are the source of truth for the current migration sequence. See [supabase/MIGRATION_GUIDE.md](./supabase/MIGRATION_GUIDE.md) and [supabase/SCHEMA.md](./supabase/SCHEMA.md).

## 5. Setup and deployment phases

### Phase 0 — Prerequisites

- Node.js 22.13+ or 24+, and npm.
- A Supabase project with email authentication enabled.
- A Google Gemini API key from Google AI Studio. The free tier may be sufficient for development and demos; model availability and quotas vary.
- For Android: JDK 21, Android SDK, and Android Studio.
- Supabase CLI access for linking, migrations, secrets, and Edge Function deployment.

### Phase 1 — Install and configure the local web app

Run these commands in PowerShell from the repository directory:

```powershell
cd "C:\Users\phath\Music\Project Potfoilo\edupath-sa"
npm ci
Copy-Item .env.example .env
```

Edit `.env` and set the public Supabase project values:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
```

Use the project's publishable/anon key only. Never put a Supabase service-role/secret key, Gemini key, or other server credential in `.env`, source code, or any `VITE_` variable. The `VITE_` values are included in the public frontend build.

### Phase 2 — Prepare Supabase data and authentication

1. In Supabase, enable the Email provider and configure the allowed redirect/site URLs for local development and production.
2. For a **new** database, follow the baseline schema and migration procedure in [README.md](./README.md) and the migration guide. Use the Supabase SQL Editor for the baseline schema where applicable, then apply the incremental catalogue, security, and feature migrations in order.
3. For an **existing EduPath database**, back it up and apply pending migrations in timestamp order. Do not run `schema.sql` over it.
4. To apply tracked migrations with the CLI, link the project and push the migrations:

   ```powershell
   npx supabase@latest login
   npx supabase@latest link --project-ref your-project-ref
   npx supabase@latest db push
   ```

5. Create an account and verify that registration, email confirmation (if enabled), sign-in, and profile creation work.
6. To grant the initial administrator, use the owner-level SQL procedure documented in [README.md](./README.md). Never grant roles by changing client code.

### Phase 3 — Configure Google Gemini and deploy the AI function

Quick path: run `npm run ai:setup`. It performs steps 1–4 below interactively and never writes the key into the project.

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/api-keys). Free-tier access has model-specific quotas; check the current limits in AI Studio. The guided setup rejects incompatible keys and suggests models currently available to the key.
2. Run `npm run ai:setup`. It masks the key, checks model access, makes a small test request, stores `GEMINI_API_KEY`, `GEMINI_MODEL_RESEARCH`, and `GEMINI_MODEL_FAST` as Supabase function secrets, and can deploy `ai`. It does not write the key into the project. Run it again to replace the key or models.
3. Signed in, run `checkAiHealth()` from `src/lib/ai.js`. It confirms the key and that both model IDs exist, without generating text.

**Free-tier privacy:** Google's Gemini API pricing documentation says Free-tier content may be used to improve Google's products. EduPath AI requests include learner details such as subjects and marks, interests, grade, and province. Use synthetic profiles for free-tier demos; do not send identifiable or sensitive learner information unless you have reviewed Google's terms, obtained appropriate consent, and met privacy obligations (including POPIA). See the [Gemini API pricing and data-use terms](https://ai.google.dev/gemini-api/docs/pricing).

Google Search grounding has separate model and usage-tier availability. The setup script's probe checks ordinary text generation only; it does not test grounded research. Review [Google Search grounding requirements](https://ai.google.dev/gemini-api/docs/google-search) and the project's active AI Studio limits before relying on research features with a free key.

Never put these secrets in the client environment. If AI requests fail, check the key's project, current quota, model IDs, grounding availability, and the `ai` function logs (each call logs an `ai_usage` line with model, latency and token counts).

**Rollback:** the previous `claude` function remains deployed. Setting `VITE_AI_FUNCTION=claude` on the web host and rebuilding switches back. After Gemini is verified in production, delete the `claude` function and the `ANTHROPIC_API_KEY` secret.

### Phase 4 — Run and validate locally

Start the Vite development server:

```powershell
npm run dev
```

Open the local address printed by Vite (normally `http://localhost:5173`). Before release, test the following with a real test account:

1. Sign up/sign in, sign out, and protected-route redirects.
2. Profile edits, subjects/marks, and APS calculation.
3. Image and PDF autofill, including manual correction.
4. The Pathway Advisor (rule-based pathway, AI overview, follow-up question) and, as an admin, its grounded research panel with source links and Google Search suggestions. Funding status badges, last-checked dates and the admin **Check now** button.
5. Course browsing, saved courses, and matching against verified catalogue records.
6. Application tracking, cost planning, funding, academic goals, and tasks.
7. Admin role boundaries, catalogue verification, and the bulk-import preview/duplicate/report flow.
8. RLS behavior using more than one test account; confirm one learner cannot read or edit another learner's private data.

Useful repository checks:

```powershell
npm run build
node --test src/lib/reportCardParser.test.js
```

### Phase 5 — Build and publish the web app

```powershell
npm run build
npm run preview
```

Deploy `dist/` to a static web host. For Netlify, use `npm run build` as the build command and `dist` as the publish directory. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's environment settings, configure Supabase Auth site/redirect URLs, and deploy the `ai` Edge Function separately. Deploying the website does not deploy database migrations or Edge Functions.

### Phase 6 — Build the Android app

The Android Capacitor project is already present; do not add the Android platform again.

```powershell
npm run android:sync
Set-Location android
.\gradlew.bat assembleDebug
```

The debug package is `android\app\build\outputs\apk\debug\app-debug.apk`. Alternatively, open the native project:

```powershell
Set-Location ..
npm run android:open
```

Test on an emulator or device. For distribution, generate a signed release build in Android Studio and keep signing keys and passwords outside source control.

### Phase 7 — Operate and maintain

- Keep the Supabase schema, RLS policies, Edge Function, and frontend deployment in sync.
- Back up production data before migrations and review generated SQL.
- Rotate provider keys immediately if exposed; update secrets in Supabase, never by committing them.
- Review Google Cloud (Gemini) and Supabase usage, quotas, errors, and costs.
- Keep catalogue URLs, requirements, verification status, and application dates current.
- Re-test role restrictions, RLS, AI failure states, and mobile navigation after changes.

## 6. Important commands

| Purpose | Command |
|---|---|
| Install from lockfile | `npm ci` |
| Preflight check (Node, `.env`, leaked secrets) | `npm run doctor` (also runs before `npm run dev`) |
| Start local web server | `npm run dev` |
| Run automated tests | `npm test` |
| Tests + production build | `npm run check` |
| Production build | `npm run build` |
| Preview production build | `npm run preview` |
| Check report-card parser | `npm test` |
| See which migrations the live database has | `npm run db:status` |
| Preview migrations without applying | `npm run db:preview` |
| Back up the linked database | `npm run db:backup` |
| Apply database migrations (after a backup) | `npm run db:push` |
| Set up or change Gemini key and models (guided) | `npm run ai:setup` |
| Deploy AI (Gemini) function | `npm run fn:deploy` |
| Deploy all Edge Functions | `npm run fn:deploy:all` |
| Regenerate institution seed and course-import template from the TSV | `npm run catalogue:build` |
| Sync web app to Android | `npm run android:sync` |
| Build Android debug APK | `.\gradlew.bat assembleDebug` (from `android`) |

## 7. Repository map

```text
src/
  App.jsx                  Routes and protected page layout
  components/              Shared UI and navigation
  context/                 Authentication, admin, and language state
  lib/                     Supabase clients, API modules, APS, OCR, AI client (`ai.js`)
  pages/                   Learner, catalogue, and administrator screens
  data/                    Static discovery sample content
supabase/
  functions/ai/            Authenticated Gemini Edge Function (current)
  functions/claude/        Previous Claude function (rollback only; remove after go-live)
  functions/manage-users/  User-management Edge Function
  functions/deadline-reminders/
                           Deadline email function (requires Resend and a protected scheduler)
  migrations/              Incremental database schema changes
  schema.sql               Baseline schema for new databases
  config.toml              Supabase local/function configuration
scripts/                   Local checks, database helpers, AI setup, catalogue build
catalogue/                 Institution source TSV and generated course-import template
docs/                      Audit and implementation planning notes
android/                   Capacitor Android project
public/                    Static assets and SPA deployment configuration
dist/                      Generated web build output; do not edit by hand
```

The application has separate API modules in `src/lib/` for the catalogue, funding, applications, academic goals, cost plans, saved courses, content, bulk imports, and user management. Use these modules and existing UI patterns when extending a feature.

## 8. Known launch checks

- Replace the sample courses, events, communities, opportunities, and success stories in `src/data/discover.js` with real, current, appropriately licensed/consented content before presenting them as real activity.
- Test the admin **Check now** funding flow and the funding status badges after applying `20261207150000_funding_status_and_admin_ai.sql`.
- Apply and verify all outstanding migrations in the target Supabase project, including course-category RLS, South African institution seed, and AI matching/quota migrations. Check the linked database rather than assuming a migration has been applied.
- Confirm AI quota enforcement is active after the quota migration is applied; configure its starter caps for the actual Gemini model and project quotas.
- Test learner data isolation using separate accounts and verify admin/content role boundaries in both route guards and database policies.
- Deadline reminder emails require separate Resend configuration and a secured scheduler; deploying the function alone does not schedule it.
- The previous `claude` Edge Function remains only as a rollback option. Remove it and its provider secret only after Gemini is verified in the target deployment.

## 9. Troubleshooting

- **Missing Supabase environment:** confirm `.env` exists, both `VITE_` values are set, and restart `npm run dev`.
- **AI not configured:** verify `GEMINI_API_KEY` and `GEMINI_MODEL_RESEARCH` are Supabase Edge Function secrets on the linked project, deploy `ai`, and run `checkAiHealth()`.
- **AI auth error:** sign in again and confirm the function has JWT verification enabled.
- **Research request fails:** check the Gemini key, current quota, model IDs, grounding availability, and the `ai` function logs.
- **No catalogue matches:** confirm migrations ran, course data exists, and the records are active and verified.
- **Access denied:** verify the user's role and the relevant RLS policies; do not work around the denial in the frontend.
- **Android build fails:** confirm JDK 21 and Android SDK are configured, then run `npm run android:sync` before Gradle.
- **OCR misses marks:** ask the learner to use a clear scan, check supported format and size, and enter/correct marks manually.

## 10. Safety and data handling

- Keep `GEMINI_API_KEY` and any other provider or service credentials server-side in Supabase secrets.
- Keep Row Level Security enabled and review policies whenever data tables or access paths change.
- Do not use generated guidance as an admission/funding guarantee; institution requirements change.
- The report-card autofill path runs locally; review all extracted values.
- Do not commit `.env`, signing keys, private learner data, or production credentials.
