# EduPath SA

> **Your marks. Your options. Your future.**
>
> Education and career pathway guidance for South African learners.

EduPath SA is a React application for exploring study and funding options, tracking applications, and planning next steps. It uses Supabase for authentication and learner data, Gemini for pathway guidance, and Capacitor to package the app for Android.

## Features

- **AI Pathway Advisor:** Get study suggestions informed by school subjects and marks, indicative APS calculations, interests, preferred province, and intended start year. Recommendations can include profile evidence, potential prerequisite gaps, research links, and alternative routes. Verify requirements with each institution.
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
- Gemini API, called from the authenticated Supabase Edge Function
- Tesseract.js and PDF.js for local report-card text extraction
- Capacitor 8 for Android

## Requirements

- Node.js 22.13+ or 24+
- npm
- A Supabase project
- A Gemini API key for AI recommendations, funding checks, and follow-up questions
- For Android builds: JDK 21 and Android SDK / Android Studio

## Setup

### 1. Install dependencies

```bash
npm install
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
5. Apply the database schema:

   - For a new project, run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor.
   - If the project already has the original EduPath schema, apply the saved-pathway and task migration instead. Link the project and run:

     ```bash
     npx supabase@latest login
     npx supabase@latest link --project-ref your-project-ref
     npx supabase@latest db push
     ```

     This applies migrations in `supabase/migrations/`, including [`20261024000000_pathway_planning.sql`](./supabase/migrations/20261024000000_pathway_planning.sql). Do not run the full schema over an already configured database.

The app uses the publishable/anon key in the browser; Row Level Security should remain enabled for learner-owned data. **Never put a Supabase service-role/secret key in `.env`, the web app, or the Android app.**

### 3. Configure and deploy Gemini

1. Create an API key in [Google AI Studio](https://aistudio.google.com).
2. Add it in Supabase under **Edge Functions → Secrets** with the name `GEMINI_API_KEY`. Do not add a Gemini key to `.env` or any `VITE_` variable.
3. Link the Supabase project if you have not already, replacing the placeholder with your project reference:

   ```bash
   npx supabase@latest link --project-ref your-project-ref
   npx supabase@latest functions deploy gemini
   ```

The function requires a signed-in user. It serves pathway recommendations, grounded pathway research, funding-status checks, and follow-up answers. Report-card files are handled separately in the app and are not uploaded to Gemini.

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
- Gemini credentials belong in Supabase Edge Function secrets.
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
│   ├── gemini.js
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
├── functions/gemini/          # Authenticated Gemini Edge Function
├── migrations/                # Incremental database migrations
└── schema.sql                 # Full schema for new Supabase projects
```

---

*Built for South African learners · DataFyre AI, Data Engineering & Software Solutions*
