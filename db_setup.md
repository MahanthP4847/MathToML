# Math-to-ML Bridge — Supabase & Live App Setup Guide (`db_setup.md`)

This guide gives your teammate **every exact step** to set up **Supabase** (Postgres database + user accounts + Row Level Security) and deploy the **updated personalized interface** (`feat/personalized-minimal-ux`) so new users can sign up, complete the adaptive assessment, and save progress to the cloud.

---

## Quick Architecture Note (Why Vercel, Not GitHub Pages)

- **Repository root vs. App root:** The main web application lives inside **`student-portal/`** (Next.js 16 App Router), not at the repository root.
- **Dual Mode:**
  - Without Supabase environment variables, `student-portal` runs in **Local Demo / Supervised Pilot Mode** (progress saved in browser `localStorage`).
  - Once `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`) are set, [LoginGate.tsx](student-portal/src/components/auth/LoginGate.tsx) automatically switches to **Online Multi-User Pilot Mode** (**Create Account / Sign In / Forgot Password**) backed by Supabase Auth & Postgres RLS.
- **Why not GitHub Pages (`static.yml`)?** GitHub Pages builds with `STATIC_EXPORT=true`, which strips `/api/*` server routes and SSR middleware. Use **Vercel** (or any Node.js host) for multi-user Supabase accounts and the server-side Groq AI Tutor.

---

## Step 1 — Create the Supabase Project

1. Sign in at [supabase.com](https://supabase.com) and click **New Project**.
2. Choose an organization and project name (for example `mathtoml-pilot`).
3. Set a strong **Database Password** (store it safely; not needed by the Next.js app).
4. Pick a region close to your learners (e.g., **Mumbai `ap-south-1`**).
5. Click **Create new project** and wait ~2 minutes until provisioning finishes.

---

## Step 2 — Run Both SQL Migrations (In Exact Order)

Open your Supabase Dashboard → **SQL Editor → New Query**. Run these two files **sequentially**, one after the other:

### Migration 1: Base Tables, Auth Trigger, RLS & RPCs
Copy the entire contents of [`student-portal/supabase/migrations/001_initial_schema.sql`](student-portal/supabase/migrations/001_initial_schema.sql) and click **Run**.

This creates:
- **5 RLS-protected tables:**
  - `public.profiles` — 1-to-1 with `auth.users`
  - `public.assessment_attempts` — per-user assessment history & scores
  - `public.attempt_answers` — per-item answers while active
  - `public.learning_progress` — visited/reviewed units and resume position
  - `public.daily_quests` — one optional daily quest per user per day (`Asia/Kolkata`)
- **Automatic new-user profile provisioning trigger:** `on_auth_user_created` (`public.handle_new_user()`) automatically inserts a row into `public.profiles` whenever a user signs up via Supabase Auth.
- **3 `SECURITY DEFINER` RPCs** (owner-verified via `auth.uid()` and locked with `SET search_path = ''`):
  - `start_assessment_attempt`
  - `finalize_assessment_attempt`
  - `upsert_daily_quest_state`

### Migration 2: Personalization Columns & Neutral Defaults
In a new SQL query, copy the entire contents of [`student-portal/supabase/migrations/002_personalization_profile.sql`](student-portal/supabase/migrations/002_personalization_profile.sql) and click **Run**.

This adds cleanly on top of `001`:
- `profiles.learning_profile` (`jsonb`, default `'{}'::jsonb`) — stores learner goals, format preferences, and initial assessment status
- `profiles.saved_resource_ids` (`text[]`, default `'{}'::text[]`) — stores bookmarked resources shown in **My Learning**
- Neutral column defaults (`Self-paced`, `General Track`, `math-to-ml-bridge`, `untimed`)
- Expands `assessment_attempts_kind_check` to permit `'quiz1'`, `'quiz2'`, `'initial_profile'`, `'topic_diagnostic'`, `'independent_check'`, and `'practice'`.

### Quick SQL Sanity Check
In **Database → Tables**, confirm all 5 tables show **`RLS enabled`**.  
In **Database → Functions**, confirm `handle_new_user`, `start_assessment_attempt`, `finalize_assessment_attempt`, and `upsert_daily_quest_state` exist.

---

## Step 3 — Configure Supabase Authentication

1. Go to **Authentication → Providers → Email**:
   - Confirm **Enable Email provider** is **ON**.
   - **Recommended for fast testing/pilots:** Toggle **Confirm email** **OFF** so new signups enter the Welcome/Personalize flow immediately without waiting on SMTP email verification. *(Turn Confirm email back **ON** when opening to untrusted public traffic.)*
2. Go to **Authentication → URL Configuration**:
   - **Site URL:** `https://<your-vercel-app>.vercel.app` (use `http://localhost:3000` while testing locally only).
   - **Redirect URLs:** Add all that apply:
     - `http://localhost:3000/**`
     - `https://<your-vercel-app>.vercel.app/**`
     - `https://*.vercel.app/**` *(so Vercel preview builds work for password resets)*

---

## Step 4 — Collect API Keys & Environment Variables

In Supabase Dashboard go to **Project Settings → API** (or **API Keys**):

| Key in Supabase | Env Variable Name | Safe for `NEXT_PUBLIC_`? |
|---|---|---|
| **Project URL** (`https://<ref>.supabase.co`) | `NEXT_PUBLIC_SUPABASE_URL` | Yes (public URL) |
| **Publishable key** (`sb_publishable_...`) or legacy **`anon` public key** | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` *(app also accepts `NEXT_PUBLIC_SUPABASE_ANON_KEY`)* | Yes (protected by RLS) |
| **Secret / `service_role` key** | **DO NOT SET OR EXPOSE** | **NO — never needed for normal runtime** |

For the AI Tutor drawer (`Ask about this`), get a free/API key from [console.groq.com](https://console.groq.com):
- Set **`GROQ_API_KEY`** as a **server-only** env variable (**never** prefix it with `NEXT_PUBLIC_`).

---

## Step 5 — Run Locally or Deploy to Vercel (With the New Interface)

### Important: Branch Selection
The new personalized 3-destination interface lives on branch **`feat/personalized-minimal-ux`**.
- Either deploy branch **`feat/personalized-minimal-ux`** on Vercel directly, **or** merge `feat/personalized-minimal-ux` into `main` on GitHub first.

### Option A — Local Test Run
```bash
cd MathToML/student-portal
npm ci --legacy-peer-deps
cp .env.example .env.local
```

Put your real keys inside `student-portal/.env.local`:
```dotenv
GROQ_API_KEY=gsk_your_groq_key_here
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

Start dev server:
```bash
npm run dev
# Visit http://localhost:3000
```

### Option B — Live Multi-User Deploy on Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import `MahanthP4847/MathToML`.
2. In **Project Settings / Configure Project**:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `student-portal` *(mandatory)*
   - **Install Command:** `npm ci --legacy-peer-deps`
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next`
   - **Production Branch:** `feat/personalized-minimal-ux` *(or `main` after merging)*
3. Add **Environment Variables** (enable for both Production & Preview):
   - `GROQ_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
4. **Do NOT add `STATIC_EXPORT=true`**.
5. Click **Deploy**. *(Note: Next.js inlines `NEXT_PUBLIC_*` at build time, so whenever you add or edit Supabase env vars in Vercel, trigger a fresh redeploy.)*

---

## Step 6 — Verify New User Onboarding & Cloud Persistence

1. Open your deployed URL (or `http://localhost:3000`). Confirm the login screen says **`Online Multi-User Pilot`** with **Sign In / Create Account / Forgot Password** tabs (if it still says Demo Account, `NEXT_PUBLIC_SUPABASE_*` was missing at build time).
2. Click **Create Account** and register a test learner (e.g. `tester1@example.com`).
3. Verify in **Supabase Dashboard → Authentication → Users** that the user was created, and in **Table Editor → `public.profiles`** that a matching row was automatically created by `handle_new_user()`.
4. Confirm the new user lands on the **Welcome** screen:
   - Clicking **`Personalize my learning`** walks through **Goals & Format Preferences** and opens the **Initial Cross-Topic Assessment** (12–18 untimed adaptive questions across 8 areas).
   - Completing or saving/exiting shows a personalized **`Home`** next action + **`WHY`** explanation, and updates `learning_profile` / `saved_resource_ids` in `public.profiles` via `PATCH /api/profile`.
5. Check `https://<your-app>/api/groq/status` — it should return `200` with `"hasServerKey": true`.

### What Currently Syncs to Supabase vs. Browser Storage
- **Synced directly to Postgres (`public.profiles`, `assessment_attempts`, `learning_progress`, `daily_quests`):**
  - User account session (`@supabase/ssr` cookies), `learning_profile` (`goals`, `formatPreferences`, `initialStatus`), `saved_resource_ids`, onboarding completion, timing preference, per-topic server-graded `quiz1`/`quiz2` attempts (`/api/attempts`), and Daily Quest progress (`/api/quest/today`).
- **Currently stored per-user in browser `localStorage` (`math_to_ml_portal_v3_<userId>`):**
  - Detailed item-by-item response traces (`assessmentAttempts[]`) and computed `conceptEvidence` map for the client adaptive engine (`initial_profile`). Each signed-in Supabase user still gets a strictly isolated storage key bound to their verified `user.id`.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Login still shows **Demo Account / Supervised Pilot** | `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` missing during `next build` | Add both in `.env.local` or Vercel Environment Variables and **Redeploy** |
| `/api/profile` returns `500` on save after signup | `002_personalization_profile.sql` was not run after `001_initial_schema.sql` | Run `002_personalization_profile.sql` in Supabase SQL Editor |
| New user created, but cannot sign in immediately | Email confirmation is still ON without configured SMTP | Disable **Confirm email** under Authentication → Providers → Email for testing |
| `/api/groq` or `/api/profile` returns `404` | Deployed to GitHub Pages (`STATIC_EXPORT=true`) or Vercel Root Directory not set to `student-portal` | Deploy on Vercel with Root Directory = `student-portal` and remove `STATIC_EXPORT` |
| AI Tutor drawer says AI unavailable | `GROQ_API_KEY` missing or invalid (non-AI lessons, X-Ray, sliders & quizzes still work) | Set valid server-only `GROQ_API_KEY` and redeploy |

---

## Extending Curriculum: Where Quizzes Live & How to Map New AI Concepts

### Where the Quizzes & Checks Live in the New UX
1. **Initial Level-Finding Quiz (12–18 Adaptive Questions across 8 Areas):**
   - **New users:** Shown automatically after clicking **`Personalize my learning`** on Welcome -> picking Learning Goals & Format -> **Initial Knowledge Assessment** ([`OnboardingFlow.tsx`](student-portal/src/components/onboarding/OnboardingFlow.tsx) + [`AssessmentEngine.tsx`](student-portal/src/components/assessment/AssessmentEngine.tsx)).
   - **Paused attempt:** Appears as **`Resume assessment`** on **Home**.
   - **Retake anytime:** Open **Profile Menu** (bottom-left on desktop / shell footer) → **`Personalize & Goals`**, or go to **My Learning** → **`Take Profile Check`** / **`Update / Retake Profile Check`**.
2. **Per-Topic 5-Question Quick Check (`CapabilityQuiz`):**
   - Inside **Explore** (per-topic Quick Check button) or inside **Topic Workspace → Practice** (**`Take 5-min Topic Quick Check`** / **`Retake Topic Quick Check`**).
3. **Independent Topic Check (`MasteryQuiz`):**
   - Inside **Topic Workspace → Practice** (**`Take Independent Concept Check`**) — excludes AI help during the check and updates concept evidence (`Demonstrated in check` / `Needs review`).

### Why Not Every AI/ML Concept Is Mapped Yet & How to Add New Ones
Currently, **16 canonical concepts across 8 areas** (with **32 initial assessment questions**) are mapped in the personalization engine, backing **10 full interactive lessons** (`partial-derivatives`, `chain-rule`, `matrix-mult-transpose`, `dot-product-projections`, `variance-covariance`, `eigen-basics`, `log-probability`, `gradient-descent`, `eigenvalues-pca`, `softmax-cross-entropy`). Broader AI/ML areas such as Conditional Probability/Bayes, Overfitting/Bias-Variance, SVD/QR, Constrained Optimization/Hessians, Hypothesis Testing, and Neural Nets/Transformers/Explainable AI are intentionally **not** stubbed as fake lessons — when an area lacks a full lesson, recommendations route to the closest published foundation and explain the gap honestly.

To map a **new AI concept + interactive lesson + quizzes**:
1. **Register the concept in the DAG:** Add a `ConceptDef` entry (with unique `id`, `area`, `aliases`, `symbols`, `operators`, `prerequisites`, and `topicId`) in [`student-portal/src/lib/personalization/concepts.ts`](student-portal/src/lib/personalization/concepts.ts).
2. **Add initial screening / follow-up items:** Add deterministic questions (`author-checked`) for the concept in [`student-portal/src/lib/personalization/itemBank.ts`](student-portal/src/lib/personalization/itemBank.ts).
3. **Author the interactive lesson (if adding a full lesson):** Add the `TopicNode` (ladder steps, Math-Code X-Ray specs, expandable derivations, explain-back checkpoints, viva questions) to [`student-portal/src/data/curriculum.ts`](student-portal/src/data/curriculum.ts) *(and keep [`student-portal/src/types/portal.ts`](student-portal/src/types/portal.ts) `TopicId` / `/api/attempts` allowlists updated if adding new `topicId`s)*.
4. **Add per-topic Quick Check & Independent Check items:** Add topic questions in [`student-portal/src/data/quiz1Bank.ts`](student-portal/src/data/quiz1Bank.ts) and [`student-portal/src/data/quiz2Bank.ts`](student-portal/src/data/quiz2Bank.ts).
5. **Attach curated guides/videos:** Add reviewed study/video cards in [`student-portal/src/data/resources.ts`](student-portal/src/data/resources.ts).
6. **Verify before pushing:** Run `npx tsc --noEmit`, `npm run lint`, `npm test`, and `npm run build` in `student-portal/` (`p1-personalization-engine.test.ts` automatically validates DAG acyclicity, zero duplicate items, and bank integrity).
