# Math-to-ML Bridge — Real-World Setup & Deployment Guide (`SETUP.md`)

This guide explains **every exact step** to run locally, connect **Supabase** for multi-user cloud accounts, and deploy live to **Vercel**. It also includes **Deployment FAQs** and a dedicated **AI Agent Deployment Handoff** section for any AI coding/deployment agent taking over this repository.

---

## 1. Architecture & Modes at a Glance

- **Do you need a separate backend (Express / FastAPI / Django)?**  
  **No.** `student-portal/` is a Next.js 16 App Router full-stack application. All 7 backend routes (`/api/groq`, `/api/groq/status`, `/api/profile`, `/api/attempts`, `/api/attempts/[id]/answers`, `/api/attempts/[id]/submit`, `/api/quest/today`) run as serverless Node.js functions directly on Vercel.
- **Automatic Dual-Mode Operation:**
  1. **Local / Supervised Classroom Pilot Mode** *(default when Supabase env vars are NOT set)*:
     - Uses `Demo Account` (`student@mathtoml.edu` / `math2ml-2026`) or isolated **Supervised Pilot IDs** (`P-01`, `P-02`, ...) stored in user-scoped browser `localStorage` (`math_to_ml_portal_v3_<studentId>`).
     - Includes **Settings → Shared Device: Wipe & Sign Out** for classroom laptops.
  2. **Public Multi-User Online Pilot Mode** *(activates automatically when `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set)*:
     - Switches [LoginGate.tsx](student-portal/src/components/auth/LoginGate.tsx) to real **Create Account / Sign In / Forgot Password** via `@supabase/ssr` cookie auth (and hides hardcoded demo credentials).
     - Enforces verified Supabase Auth (`supabase.auth.getUser()`) on `/api/groq`, `/api/profile`, `/api/attempts/*`, and `/api/quest/today`.
     - Enforces Postgres **Row Level Security (RLS)** and atomic `SECURITY DEFINER` RPCs so students can only read/write their own data and cannot tamper with quiz scores.

---

## 2. Verified Environment & Stack

| Component | Verified Version / Value |
|---|---|
| Node.js | `v22.x` (Node `>= 20` supported) |
| Next.js | `16.5.1` (App Router + Turbopack) |
| React | `19.3.1` |
| Tailwind CSS | `4.3.3` |
| Supabase SDK | `@supabase/supabase-js`, `@supabase/ssr` |
| AI Provider | Groq (`openai/gpt-oss-120b` default, `openai/gpt-oss-20b` fast) |
| App Root Directory | `student-portal/` (NOT repository root) |

---

## 3. Local Development Setup

```bash
# 1. Enter the Next.js app directory
cd student-portal

# 2. Install dependencies (use --legacy-peer-deps due to vitest@5 / @types/node@20 peer metadata)
npm ci --legacy-peer-deps

# 3. Copy the environment template (never commit .env.local)
cp .env.example .env.local
```

Edit `student-portal/.env.local`:

```dotenv
# Required for live Groq AI Tutor inference (server-only — NEVER prefix with NEXT_PUBLIC_)
GROQ_API_KEY=gsk_your_real_groq_key_here

# Optional: Leave blank for Local Supervised Pilot mode.
# Fill BOTH to activate Multi-User Online Pilot (Supabase Auth + Postgres RLS):
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
# (Legacy Supabase projects may use NEXT_PUBLIC_SUPABASE_ANON_KEY instead; the app accepts either.)
```

Run locally:

```bash
npm run dev
# Opens on http://localhost:3000
```

Run full verification locally before pushing:

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
# PowerShell:
$env:PW_USE_PROD='1'; npm run test:e2e
# Bash / macOS / Linux:
PW_USE_PROD=1 npm run test:e2e
```

---

## 4. Supabase Setup (Multi-User Online Pilot)

Follow these exact steps once when setting up your cloud database and authentication:

### Step 4.1 — Create the Supabase Project
1. Sign in at https://supabase.com and click **New Project**.
2. Choose a region close to your users (e.g., **Mumbai `ap-south-1`** for RVCE / India pilots).
3. Wait ~2 minutes for Postgres provisioning to finish.

### Step 4.2 — Run the SQL Migration (Tables + RLS + RPCs)
1. Open **SQL Editor → New Query** in the Supabase Dashboard.
2. Copy the **entire** contents of [`student-portal/supabase/migrations/001_initial_schema.sql`](student-portal/supabase/migrations/001_initial_schema.sql) and click **Run**.
3. Verify in **Table Editor** that these 5 tables exist with RLS enabled (`RLS enabled` shield icon):
   - `public.profiles`
   - `public.assessment_attempts`
   - `public.attempt_answers`
   - `public.learning_progress`
   - `public.daily_quests`
4. Verify in **Database → Functions** that these 4 functions exist:
   - `handle_new_user` (trigger on `auth.users`)
   - `start_assessment_attempt`
   - `finalize_assessment_attempt`
   - `upsert_daily_quest_state`

### Step 4.3 — Configure Authentication URLs
1. Go to **Authentication → URL Configuration**:
   - **Site URL:** `https://<your-app>.vercel.app` (or `http://localhost:3000` while testing locally)
   - **Redirect URLs:** Add both:
     - `http://localhost:3000/**`
     - `https://<your-app>.vercel.app/**`
     - `https://*.vercel.app/**` *(optional, if you want Vercel Preview URLs to work with password reset links)*
2. Go to **Authentication → Providers → Email**:
   - Ensure **Enable Email provider** is ON.
   - **Pilot Tip:** If students in a lab session should sign up and enter immediately without waiting for confirmation emails, toggle **Confirm email** OFF during the pilot (turn it back ON for open public launches).

### Step 4.4 — Copy API Keys
1. Go to **Project Settings → API** (or **API Keys**).
2. Copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (or legacy `anon` public key) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. **NEVER** copy `service_role` / `SUPABASE_SECRET_KEY` into `NEXT_PUBLIC_*` or browser code. This app does **not** require a service-role key for normal operation because all writes go through authenticated RLS + `SECURITY DEFINER` RPCs.

---

## 5. GitHub Push & Vercel Deployment

### Step 5.1 — Push to a GitHub Repository You Control
*(The upstream `prajwal832497/math-to-ml` remote returns `403` unless you are added as a collaborator.)*

```bash
# Option A: Push to your own repo or fork
git remote set-url origin https://github.com/<your-username>/<your-repo>.git
git push -u origin feat/dtl-corrected-learning-flow

# Option B: Merge into main first if deploying from main
git checkout main
git merge feat/dtl-corrected-learning-flow
git push -u origin main
```

### Step 5.2 — Configure Vercel Project
1. Go to https://vercel.com/new → **Import Git Repository** → select your repository.
2. Configure **Build and Output Settings**:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `student-portal` *(Click **Edit** and select `student-portal` — mandatory!)*
   - **Install Command:** `npm ci --legacy-peer-deps`
   - **Build Command:** `npm run build` *(default)*
   - **Output Directory:** `.next` *(default)*
3. Add **Environment Variables** (Vercel → **Settings → Environment Variables**):

| Variable Name | Required? | Scope | Notes |
|---|---|---|---|
| `GROQ_API_KEY` | Yes (for AI Tutor) | Server-only (Prod + Preview) | Never use `NEXT_PUBLIC_GROQ_API_KEY` |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes (for Case B cloud auth) | Prod + Preview | From Supabase Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes (for Case B cloud auth) | Prod + Preview | Publishable or legacy `anon` public key |

4. **CRITICAL — Do NOT set `STATIC_EXPORT=true`** in Vercel. Setting `STATIC_EXPORT=true` switches Next.js into static HTML export mode (`output: 'export'`), which deletes all `/api/*` server routes and middleware.
5. Click **Deploy**.

### Step 5.3 — Ignore GitHub Pages Static Workflow (`.github/workflows/static.yml`)
The legacy `.github/workflows/static.yml` workflow from upstream builds a static export for GitHub Pages and **cannot** run `/api/groq` or Supabase SSR routes. Use **Vercel** for live deployment.

---

## 6. Post-Deployment Smoke Test Checklist

Run these 6 checks immediately after your first Vercel deploy:

1. **API Health:** Visit `https://<your-app>.vercel.app/api/groq/status` → must return HTTP `200` with `{"hasServerKey":true,"defaultModel":"openai/gpt-oss-120b","availableModels":["openai/gpt-oss-120b","openai/gpt-oss-20b"]}`.
2. **Auth Gate on `/api/groq`:** While signed out, `POST /api/groq` must return `401 UNAUTHENTICATED` (when Supabase is configured).
3. **Two-User Isolation (T02):**
   - Create Account A → complete Onboarding → open Gradient Descent → finish Quick Check → Sign Out.
   - Open an Incognito window → create Account B → verify Account B starts fresh with zero data from Account A.
4. **Unassessed Studio Access (T04):** As Account B (before taking any Quick Check), go to **Explore → Gradient Descent → Studio** → verify all 5 tabs (`Understand`, `Math & Steps`, `Code`, `Experiment`, `Review`) open without a forced Quiz 1 block.
5. **Live Groq Tutor:** Ask a question in Studio → verify real response renders with KaTeX math and no console errors.
6. **Mobile Reflow (T18):** Open DevTools device toolbar at `375×812` → verify mobile bottom nav is visible and there is no page-wide horizontal scroll.

---

## 7. Deployment FAQs & Troubleshooting

### Q1: `npm ci` fails with `ERESOLVE could not resolve: peerOptional @types/node@"^22.0.0" from vitest@5.1.2`
**Fix:** Use `npm ci --legacy-peer-deps` locally and set **Install Command** to `npm ci --legacy-peer-deps` in Vercel Project Settings.

### Q2: `/api/groq` returns `404` on Vercel or GitHub Pages
**Cause:** Either Vercel **Root Directory** was left at repo root instead of `student-portal`, OR `STATIC_EXPORT=true` was set in environment variables.  
**Fix:** Set Root Directory to `student-portal`, remove `STATIC_EXPORT`, and redeploy.

### Q3: `/api/profile`, `/api/attempts`, or `/api/quest/today` returns `503 SUPABASE_NOT_CONFIGURED`
**Cause:** `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`) is missing in `.env.local` or Vercel Environment Variables.  
**Fix:** Add both variables and **redeploy** (Next.js inlines `NEXT_PUBLIC_*` variables at build time).

### Q4: Login screen still shows "Demo Account / Supervised Pilot ID" instead of "Create Account / Sign In"
**Cause:** Same as Q3 — `NEXT_PUBLIC_SUPABASE_*` env vars were not present during `next build`.  
**Fix:** Set both variables in Vercel and trigger a fresh build (clear build cache if needed).

### Q5: `npm run build` fails on Windows/OneDrive with `EPERM` or `EBUSY` on `.next/`
**Fix:** Stop any running `npm run dev` server first. `package.json` already runs `node scripts/clean-next.mjs` in `prebuild` with retry backoff. If OneDrive still locks `.next/`, pause OneDrive sync briefly or move the checkout to a non-synced folder like `C:\dev\mathtoml`.

### Q6: Next.js 16 prints `The "middleware" file convention is deprecated. Please use "proxy" instead.`
**Answer:** This is a non-blocking Next.js 16 informational warning. `src/middleware.ts` builds and runs cleanly on Vercel (`ƒ Proxy (Middleware)`). You can migrate `middleware.ts` → `proxy.ts` later if desired, but it is not required for deployment.

### Q7: Groq Tutor returns `504 GROQ_TIMEOUT` or `429 RATE_LIMITED`
**Answer:** `/api/groq` has a 35s upstream timeout and a `20 req/min` per-user sliding-window limiter. All authored lessons, symbol translators, shape checkers, simulators, cheat sheets, viva cards, and quizzes continue working offline without Groq. On Vercel Pro/Fluid Compute, if long derivations time out at 10s, set `export const maxDuration = 60;` in `student-portal/src/app/api/groq/route.ts`.

### Q8: `git push` fails with `403 Permission denied`
**Cause:** `origin` still points to `prajwal832497/math-to-ml`.  
**Fix:** Point `origin` to your own GitHub repo/fork (`git remote set-url origin <your-repo-url>`) or request collaborator write access from the repo owner.

---

## 8. AI Agent Deployment & Maintenance Handoff

If **another AI agent** is asked to deploy, audit, or extend this repository, follow these strict invariants:

1. **Workspace Root vs. App Root:**
   - The active Next.js application is in `student-portal/`. Do **not** touch `faculty-portal/`, `stitch-handoff/`, or `.github/workflows/static.yml` unless explicitly requested.
2. **Scope & Exclusion Lock (Non-Negotiable):**
   - **DO NOT** build or re-enable excluded features: `#03` (formula notebook), `#05` (audio recap player — `audioRecap` in `curriculum.ts` is unrendered legacy data), `#12` (exam mapper), `#17` (error-log analyzer), `#18` (mandatory by-hand stage), `#19` (bug hunt), `#24` (partner check-in), `#26` (QR notes).
   - **DO NOT** activate `#23` (anonymous `"I'm Lost Here"` submission button/endpoint) until the team explicitly clears its `HOLD / WAIT` status.
   - **DO NOT** re-introduce a compulsory Quiz 1 gate blocking `TopicStudio.tsx` for unassessed learners.
3. **Security & Secret Hygiene:**
   - **NEVER** add `NEXT_PUBLIC_GROQ_API_KEY` or expose `SUPABASE_SECRET_KEY` / `service_role` in client code.
   - **NEVER** trust client-supplied `userId`, `score`, `level`, or `deadline` in online mode — server routes derive identity exclusively from `getVerifiedServerUser()` (`supabase.auth.getUser()`).
   - **NEVER** commit `.env.local` or print secret values in logs.
4. **Database Migrations:**
   - The canonical schema is `student-portal/supabase/migrations/001_initial_schema.sql`. Always test SQL changes on a non-production Supabase project first. Keep `SECURITY DEFINER` RPCs pinned with `SET search_path = ''` and explicit `REVOKE ALL ... FROM PUBLIC; GRANT EXECUTE ... TO authenticated;`.
5. **Pre-Deploy Verification Commands (Must All Exit 0):**
   ```bash
   cd student-portal
   npm ci --legacy-peer-deps
   npx tsc --noEmit
   npm run lint
   npm test
   npm run build
   PW_USE_PROD=1 npm run test:e2e
   ```
   - Note: `e2e/legacy-baseline/` holds archived pre-refactor tests and is intentionally excluded via `playwright.config.ts` and `tsconfig.json`. Active E2E coverage lives in `e2e/corrected-flow.spec.ts`.
   - Note: `src/tests/m3.test.tsx` includes 2 live `api.groq.com` tests that read `GROQ_API_KEY` from `.env.local`; do not report skipped or mocked runs as live verification.
6. **Before Pushing or Deploying:**
   - Confirm which GitHub remote URL and Vercel project the user authorizes before running `git push` or `vercel --prod`.
