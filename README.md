# MATH to ML

Interactive mathematics-to-machine-learning learning portal built with Next.js, TypeScript, Tailwind CSS, KaTeX, React Flow, and the Groq API.

## Architecture

- `student-portal/` (`http://localhost:3000`): Primary interactive student learning application featuring:
  1. Dummy student login gate (`student@mathtoml.edu` / `math2ml-2026`)
  2. Interactive topic & prerequisite selection across 10 `math-to-ml` topics
  3. 10-minute capability assessment quiz (countdown timer, early submit, timeout auto-submit)
  4. Adaptive Topic Studio with Math-to-Code X-Rays, interactive simulators, and Groq-powered AI tutoring calibrated to the student's Quiz 1 capability profile
  5. In-course mastery verification quiz
- `faculty-portal/` (`http://localhost:3001`): Companion terminology alignment view sharing the canonical 10-topic IDs and `LostSignalEvent` contract.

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
