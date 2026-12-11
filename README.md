# MATH to ML

Interactive mathematics-to-machine-learning learning portal built with Next.js, TypeScript, Tailwind CSS, KaTeX, React Flow, and the Groq API.

## Architecture

- `student-portal/` (`http://localhost:3000`): Primary interactive student learning application featuring:
  1. First-time welcome with optional personalization & discreet explore-without-personalization path
  2. Cross-topic initial adaptive knowledge check (12–18 items, untimed default, "I don't know" unscored)
  3. Three-destination navigation (`Home`, `Explore`, `My Learning`) + Profile Menu
  4. Unified Topic Workspace (`Learn` & `Practice`) with Math-to-Code X-Rays, simulators, and an optional contextual AI Tutor drawer
  5. Independent Concept Checks (`Demonstrated in check` / `Needs review`)
- `faculty-portal/` (`http://localhost:3001`): Companion terminology alignment view sharing the canonical 10-topic IDs.

## Run Locally (`student-portal/`)

```powershell
cd student-portal
npm install --legacy-peer-deps
Copy-Item .env.example .env.local
# Add GROQ_API_KEY=<your-groq-key> to .env.local (or enter it in-app)
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Mode

```powershell
cd student-portal
npm run build
npm run start
```

### Demo Credentials

- **Email:** `student@mathtoml.edu`
- **Password:** `math2ml-2026`

## Automated Verification (`student-portal/`)

```powershell
cd student-portal
npx tsc --noEmit
npm run lint
npm test
npm run test:e2e
```
