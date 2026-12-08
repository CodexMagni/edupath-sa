# EduPath SA — Technical Audit and Gemini Migration Plan

Date: 2026-12-07 · Status: Phases 1–3 complete; Phase 4 awaiting approval.

## Phase 1 — Repository identification

| Item | Finding |
|---|---|
| Canonical repo | `github.com/CodexMagni/edupath-sa`, branch `main` |
| Local clone | remotes point at `github.com/ST10369372/edupath-sa`; both `main` branches are at commit `b2ea9e9`, so the code is the same |
| Working tree | about 120 uncommitted changes (admin dashboard, catalogue, Claude function, landing redesign). **Commit or branch before starting Phase 4.** |
| Stack (verified) | React 18, Vite 5, Tailwind 3, React Router 6, Supabase JS 2, Capacitor 8 (Android project present), Tesseract.js 7, PDF.js 6, xlsx |
| Tests | One suite: `src/lib/reportCardParser.test.js`, 7 tests, all passing (`npm test`) |
| Build | `npm run build` passes |

## Phase 2 — Architecture and security review

### AI usage today (Claude Edge Function `claude`)

| Page | Action | Status |
|---|---|---|
| PathwayAdvisor | `pathway`, `follow-up` | Works (web-researched) |
| CourseMatcher | `course-match`, `follow-up` | Works; server reloads only verified, active courses |
| FundingDirectory | `course-match` | **Broken**: sends courses without `id`, so the server always answers "No matching verified course records". Also runs one query per saved course, and the action is wrong for this page |
| WellnessSupport | none | Unused AI import (removed) |
| `funding-status` action | — | Implemented server-side but **never called** from the UI (`verifyFundingStatus` unused) |

Deterministic work (APS, deadlines, CRUD, filtering) is already done without AI. Learner data sent to the AI is limited to subjects, marks, interests, province, grade and start year, with no names or ID numbers.

### Security findings

| # | Severity | Finding | Status |
|---|---|---|---|
| S1 | High | `deadline-reminders` had no caller check. Any signed-in learner's JWT passes `verify_jwt` and could trigger bulk email to every learner | **Fixed**: requires the service-role key or `CRON_SECRET` |
| S2 | High | `course_categories` has no RLS, so anyone with the anon key can modify categories | **Migration written** (`20261207120000_course_categories_rls.sql`), **not applied** |
| S3 | Medium | `deadline-reminders` email lookup (`auth_users:user_id(email)`) cannot work through PostgREST, so no reminders were ever sent | **Fixed**: uses the Admin API |
| S4 | Medium | Learner-entered institution and programme text went into email HTML unescaped | **Fixed** |
| S5 | Medium | Learner email addresses written to error logs | **Fixed** |
| S6 | Medium | `.env` was committed in earlier history (before `abc1deb`) | Rotate every key it ever held |
| S7 | Medium | No per-user AI rate limit, so one account can generate unbounded cost | Planned (Phase 4) |
| S8 | Low | No consent or POPIA notice before AI processing of marks; no retention policy for AI outputs | Planned (Phase 5) |
| OK | — | Role escalation blocked by the `protect_profile_role_escalation` trigger; `manage-users` checks `system_admin` server-side; no service-role key in client code; no file uploads leave the device (OCR is local; no storage buckets) | — |

RLS is enabled on every other table (35 tables checked). Isolation between learners still needs a live test with two accounts (see Phase 6).

### Incomplete or duplicated

- `/aps-improved` duplicates `/aps` and is not linked in the sidebar.
- Admin routes `staff`, `roles` and `learners` all render the user-management page; `settings` is a placeholder.
- `courses.last_verified_at` exists but is not shown to learners (needed for freshness indicators).

## Phase 3 — Gemini migration plan

### Design

- **New function `ai`** (provider-neutral name), with provider code in `supabase/functions/ai/gemini.ts`. The existing `claude` function stays deployed until Gemini is verified, as the rollback path.
- **`src/lib/ai.js`** keeps the same exported function names as `claude.js`, so pages change by one import line.
- **SDK:** Google's official Gen AI SDK (`@google/genai`) via `npm:` in Deno. Version pinned after checking the current release.
- **Secrets (server-side only):** `GEMINI_API_KEY`, `GEMINI_MODEL_RESEARCH`, `GEMINI_MODEL_FAST`. **No model ID is hardcoded.** Google's docs currently disagree on which IDs are stable, so the `health` action calls the models endpoint to confirm the configured IDs exist before go-live.
- **Grounding:** Google Search grounding for `pathway` and `funding-status`. Sources (URL, title) come from the grounding metadata, and each response carries `research_checked_at`. Forum reports say grounding metadata can come back empty when a JSON schema is combined with search. So research actions ask for JSON in the prompt and validate it server-side, while `course-match` and `follow-up` use native JSON-schema output.
- **Validation:** every response is checked against a schema before it reaches React. Invalid output becomes an error, never a fabricated result. The validators are pure TypeScript with `node --test` unit tests.
- **Limits:** input caps (already present), output token caps, a 100-second timeout, 1 retry on 429/5xx only, and a per-user daily cap per action.
- **Monitoring (new additive table `ai_requests`):** user, action, model, status, latency, tokens, error code. Learners can't read it; admins see aggregates on the reports page.
- **Cache (new additive table `ai_research_cache`):** used only for non-personal research (funding status per opportunity, 24-hour expiry). Each entry stores the cache key, result, sources, research time and expiry. Expired entries are never shown as current. Pathways are personal and are not cached.

### Affected files

New: `supabase/functions/ai/{index,gemini,validate}.ts`, `src/lib/ai.js`, two additive migrations, validator tests. Changed: PathwayAdvisor, CourseMatcher, FundingDirectory (repurposed to `funding-status`), AdminReports, README, PROJECT_DOCUMENTATION, `scripts/doctor.mjs`, `package.json` scripts.

### Risks

1. **Quality regression:** Gemini output differs from Claude's. Mitigation: run both functions on the same 10 test profiles before switching.
2. **Model availability changes.** Mitigation: models are configured by secret, and the health check confirms them.
3. **Grounding citations may be empty.** Mitigation: the UI shows "no sources returned, verify with the institution" instead of hiding it.
4. **The migrations need approval** before `db push` to production.

## Improvement evaluation

| Improvement | Current state | Recommendation |
|---|---|---|
| Roadmap / next steps | `pathway_tasks` exists | Reuse; link from pathway results |
| Course comparison | SavedCourses lists courses | Add side-by-side view (small, fits) |
| Bursary tracker | `saved_funding` exists | Add status and deadline fields only if needed |
| Academic progress | AcademicProgress page exists | Keep |
| Career explorer | Not present | Defer; needs reliable career data, not AI invention |
| Deadline reminders | Function now fixed | Needs Resend domain and cron set up |
| Admin monitoring / AI errors | Not present | Build on `ai_requests` |
| Freshness indicators | `last_verified_at` exists, not shown | Show "verified N days ago" on course pages |
| Android responsiveness | Capacitor present | Test after Phase 5 with `npm run android:sync` |
