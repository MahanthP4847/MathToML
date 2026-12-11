# MATH to ML — Student Learning Portal

Next.js 16 (App Router) + React 19 + TypeScript application running on `http://localhost:3000`.

## Setup

```powershell
npm install --legacy-peer-deps
Copy-Item .env.example .env.local
```

Set `GROQ_API_KEY` inside `.env.local` using a key from [console.groq.com/keys](https://console.groq.com/keys), or enter a key directly in the in-app Groq API key modal (stored in `sessionStorage` for the active browser session).

## Demo Student Credentials

- **Email:** `student@mathtoml.edu`
- **Password:** `math2ml-2026`

## 5-Stage Learning Flow

1. **Student Login**: Client-side authentication with clear invalid-credential feedback and persistent session state.
2. **Topic Selection**: Choose any of the 10 `math-to-ml` topics (3 ML targets and 7 foundational math concepts) via topic cards or the Math Family Tree.
3. **10-Minute Capability Assessment (Quiz 1)**: 600-second countdown timer with early submission and automatic submission at `00:00`. Records `Beginner`, `Intermediate`, or `Advanced` capability and weak/strong concepts.
4. **Adaptive Topic Studio & Groq Tutor**: Interactive Math-to-Code X-Ray, live parameter simulators, and Groq-powered lessons, Q&A, and Explain-It-Back feedback calibrated to your Quiz 1 profile.
5. **In-Course Mastery Verification (Quiz 2)**: Post-study quiz evaluating topic mastery (`>= 70%` Mastered vs. Needs Review) with per-question explanations.

## Available Scripts

- `npm run dev` — Start development server on `http://localhost:3000`
- `npm run build` — Build production Next.js server bundle (includes `/api/groq` routes)
- `npm run start` — Start production server on `http://localhost:3000`
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit & integration tests once
- `npm run test:watch` — Run Vitest in watch mode
- `npm run test:e2e` — Run Playwright end-to-end tests against `http://localhost:3000`

### Optional Static Export

```powershell
$env:STATIC_EXPORT = 'true'; npm run build
```

Note: Static export disables Next.js server API routes (`/api/groq/*`).
