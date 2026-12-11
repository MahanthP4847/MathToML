# Math-to-ML Bridge — Personalization & Minimal UX Handoff Report

**Branch:** `feat/personalized-minimal-ux` (branched from `bb09845`)  
**Scope:** In-place UX refinement, first-time adaptive personalization (P0), two-section learning workspace consolidation, institutional/academic-scheme scrubbing, and regression verification across `student-portal` and `faculty-portal`.  
**Deployment Status:** Local build and automated verification only; **not** merged into `main` and **not** claimed as deployed to production.

---

## 1. Key Decisions & Assumptions

1. **Client-First Persistence with Optional Supabase Sync:** By default, `student-portal` runs in local-first mode (`localStorage` + `sessionStorage`) cleanly supporting both browser use and `STATIC_EXPORT=true` builds via [build-portal.mjs](file:///c:/Users/jaira_dpg25fp/OneDrive/Desktop/mathtoml/MathToML/student-portal/scripts/build-portal.mjs). When running in client-only mode, assessment scores are explicitly formative and browser-local rather than tamper-proof server credentials. Server API routes ([`/api/profile`](file:///c:/Users/jaira_dpg25fp/OneDrive/Desktop/mathtoml/MathToML/student-portal/src/app/api/profile/route.ts), `/api/attempts/*`, `/api/quest/today`, `/api/groq`) remain intact for Next.js server deployments with Supabase/Groq environment variables configured.
2. **Deterministic Rule-Based Adaptive Engine (Not Psychometric IRT):** Initial screening and follow-up branching use an inspectable, deterministic FNV-1a seeded selector over a curated 32-item `author-checked` bank (`init-1`). Unknown (`"I don't know"`) responses, confidence ratings, and timing are stored separately and never falsify correctness or extrapolate unassessed topics into synthetic competence scores.
3. **Neutral Terminology in Learner UI:** Learner-facing assessment views report conservative evidence badges (`Demonstrated in check`, `Needs review`, `Developing`, `Not checked`) rather than claiming permanent mastery, while keeping `MasteryResult.verdict` (`'Mastered' | 'Needs Review'`) stable in internal persisted records to avoid breaking historical progress or unit-level scoring contracts.

---

## 2. Before / After Navigation & Learner Flows

### Navigation Shell Comparison
| Area | Before (`bb09845`) | After (`feat/personalized-minimal-ux`) |
|---|---|---|
| **Primary Navigation (Desktop & Mobile)** | 6 desktop rail destinations (`Home`, `Explore`, `My Learning`, `Resources`, `Settings`, `Daily Quest`) and 5 mobile bottom tabs | **3 primary destinations** everywhere: `Home`, `Explore`, and `My Learning` (`LeftRail` + `MobileBottomNav` `grid-cols-3`) |
| **Account, Preferences & Sign Out** | Inline Settings destination + separate Sign Out button in rail | **1 `ProfileMenu` popover** in shell/rail footer (`Personalize & Goals`, `Settings & Privacy`, `Reset Progress` with confirmation, `Sign Out`, `Shared Device: Wipe & Sign Out`) |
| **Global Search** | Separate rail search trigger, topbar search, and Explore search engine | **1 canonical `searchCatalog` index** surfaced via a single `⌘K` header/command shortcut and Explore's catalog search |
| **Onboarding** | Academic scheme dropdowns (year/term selectors) + format & timer selection; no initial adaptive screening | **Personalize flow (`OnboardingFlow`)**: Welcome (`Personalize my learning` + secondary `Explore without personalization` link) -> Learning Goals & optional Format/Timing preference -> Initial Cross-Topic Adaptive Check (12–18 items) |
| **Home (`HomeDashboard`)** | Multi-button hero (`Resume Learning`, `View Repair Plan`, `Topic Overview`, `Find a Topic`, `Open Gradient Descent Overview`) + duplicate progress card | **1 mutually exclusive primary CTA** (`Personalize my learning` OR `Resume assessment` OR `Continue learning`), 1 evidence-based `WHY` line, discreet `My Learning` link, and 1 compact Optional Daily Quest card |
| **Topic Workspace (`TopicStudio`)** | Separate `TopicOverview` view + 5 Studio tabs (`Understand`, `Math & Steps`, `Code`, `Experiment`, `Review`) + duplicate header topic switcher (`mlTargets`) + always-open `GroqTutorPanel` | **2 workspace sections (`Learn`, `Practice`)**, neutral header with prerequisite `Math you need:` links and `Back to [origin]` return path, plus **1 accessible slide-over Tutor Drawer (`Ask about this`)** |

### First-Time & Returning Flows
1. **First-time signed-in learner:** Lands on `Welcome` -> chooses goals (`Understand ML concepts`, `Strengthen math foundations`, `Connect math to code`) and optional format/timing -> enters `AssessmentEngine` (1 item/screen, untimed default, `"I don't know"` option, optional confidence, Save & Exit / reload resume, pre-submit review) -> views conservative Concept Evidence Profile & WHY recommendation -> lands on `Home` / recommended topic.
2. **Explore without personalization / Direct topic link:** Clicking `Explore without personalization` (or visiting a topic directly) allows immediate unblocked study in `Explore` / `TopicStudio` (`Default learning path (unassessed)` badge) with neutral tutor fallback and contextual quick check when desired.
3. **Returning learner:** Skips Welcome/Wizard automatically and lands on `Home` with `Resume assessment` (if an initial attempt is `in_progress`) or `Continue learning` pointing to the highest-priority recommendation.

---

## 3. Removed / Merged Controls & Replacements

Full baseline audit notes are documented in [ARCHITECTURE.md](file:///c:/Users/jaira_dpg25fp/OneDrive/Desktop/mathtoml/MathToML/docs/personalization/ARCHITECTURE.md). Key consolidations:

- **`Resources`, `Settings`, `Daily Quest` top-level nav items** -> `Resources` merged into `Explore` (`Resources` filter chip `explore-filter-resources`) and `My Learning` (`Saved resources`); `Settings` & `Sign Out` moved into `ProfileMenu`; `Daily Quest` surfaced only as the compact optional card on `Home` (backward-compatible state aliases `'resources'` and `'overview'` redirect to Explore Resources and TopicStudio respectively).
- **Onboarding academic year / term / scheme wording** -> Removed completely; replaced with learner-selected goals and optional format/timing preferences (`DEFAULT_ACADEMIC_PROFILE`: `Self-paced`, `General Track`, `untimed`).
- **Per-card `Overview` / `Studio` / `5m Check` triple buttons in `Explore`** -> Single primary card action (`Open topic`), with contextual 5-minute quick check inside topic readiness/My Learning when uncertain.
- **Studio header `mlTargets` switcher & 5-tab bar** -> Removed duplicate switcher (`Explore` owns catalog search/switching); consolidated 5 tabs into `Learn` and `Practice`.
- **Duplicate X-Ray & Tutor launchers** -> Deduplicated redundant symbol translator/step/pipeline panels inside `MathCodeXRay` while preserving interactive linked equation/code tokens, NumPy/PyTorch tabs, shape inspection, and `Under the Hood`; merged inline tutor and multiple launchers into one `Ask about this` (`ask-tutor-btn`) accessible drawer (`showDeveloperControls={false}` hides model dropdown and API-key controls for ordinary learners, leaving a friendly outage/retry message).

---

## 4. Adaptive Personalization Engine & Evidence Model

Implemented cleanly under `student-portal/src/lib/personalization/`:

- **Concept DAG (`concepts.ts`):** 16 canonical concepts across 8 knowledge areas (`algebra-functions`, `linear-algebra`, `calculus-optimization`, `probability`, `statistics`, `ml-foundations`, `notation`, `math-to-code`), validating prerequisite edges cleanly without cycles. All 10 published topic IDs remain intact.
- **Reviewed Item Bank (`itemBank.ts`):** 32 `author-checked` deterministic MCQ items (`BANK_VERSION = 'init-1'`) spanning all 8 areas, with misconception tags and post-submission rationales (keys and rationales withheld during checks; zero AI assistance inside active checks).
- **Deterministic Adaptive Selector (`selector.ts`):** Uses FNV-1a seeded deterministic ordering (`seed` per attempt):
  1. Phase 1 serves 8 broad screening items (1 per knowledge area).
  2. Phase 2 selects targeted follow-ups (`minItems = 12`, `maxItems = 18`) prioritizing goal-relevant uncertain/low-confidence/incorrect concepts without duplicating already-served items.
  3. Stops cleanly after 12+ items once provisional coverage is sufficient or when reviewed follow-ups are exhausted (no filler duplicates).
  4. Earlier answered items become locked read-only once subsequent dependent items are served, preventing silent re-scoring of already-branched history.
- **Conservative Evidence Interpretation (`evidence.ts`):**
  - `not_checked`: No independent scored evidence yet (`"I don't know"` recorded as `unknown`, never penalized).
  - `developing`: Mixed evidence or a single observed correct/incorrect result; suggests a targeted probe rather than diagnosing failure.
  - `needs_review`: Repeated errors (`incorrect >= 2`) or confirmed misconception on independent items without superseding independent verification.
  - `demonstrated_in_check`: At least 2 distinct independently correct items with 0 incorrect on the relevant check (newer `independent_check` achieving `correct >= 2 && incorrect === 0` supersedes prior pre-study `initial_profile`/`topic_diagnostic` errors for that concept). Confidence (`unsure` / `fairly_sure` / `very_sure`) and elapsed time never alter item correctness.
- **Recommendations & Tutor Scoping (`recommend.ts`):**
  - Ranks candidate repair steps (up to 3 immediate actions) using prerequisite dependency (unaddressed prerequisite blockers prioritized before downstream applications) and learner goals; generates neutral unassessed guidance when no evidence exists.
  - `projectEvidenceForTutor` forwards only the active topic, relevant mapped concept states, learner goal, and optional format preference to `/api/groq`.

---

## 5. Retained Feature Traceability & Exclusions

| ID | Capability | Canonical Location |
|---|---|---|
| `#01` | Five-minute topic quick check | `CapabilityQuiz` / shared assessment pattern, contextually linked per topic (`untimed` default) |
| `#02` | Topic family tree & reverse search | `Explore` -> `MathFamilyTree` graph & accessible list/reverse links |
| `#04` | Fix only what you forgot | `My Learning` (`RepairPlanView`, up to 3 repair steps) & top 1 action on `Home` |
| `#06` | Plain-language symbol translation | `Learn` -> `MathCodeXRay` interactive symbol tokens |
| `#07` | What-if sliders | `Practice` -> `InteractiveSimulator` (sliders + numeric/table controls) |
| `#08` | One-page visual guide | `Learn` -> Visual cheat sheet summary & curated guide link (`ReviewTabPanel`) |
| `#09` | Where is this used? short demos | `Learn` -> Step 4 of 4-step Learning Ladder & contextual application demo |
| `#10` | Expand math steps | `Learn` -> Expandable derivation steps |
| `#11` | Visual block-size checker | `Learn` -> `MathCodeXRay` interactive shape inspection |
| `#13` | Matched equation and code | `Learn` -> `MathCodeXRay` linked equation & NumPy/PyTorch blocks |
| `#14` | Under-the-hood step explainer | `Learn` -> `MathCodeXRay` Under-the-Hood breakdown |
| `#15` | Contextual coding helper | `Learn` -> Operator inspection + contextual Tutor Drawer (`Ask about this`) |
| `#16` | Formula-to-steps builder | `Learn` -> Interactive step ordering / derivation check |
| `#20` | Four-step learning ladder | `Learn` -> Default structured 4-step sequence |
| `#21` | Explain-it-back check | `Practice` -> Explain-it-back self-check + optional advisory Tutor feedback |
| `#22` | Conceptual why-question bank | `Practice` -> Viva conceptual why-questions |
| `#25` | Generic cross-subject teaching starter kit | `Explore` -> `Resources` filter (`TeachingKitView`, neutral metadata) |
| `#27` | Smart study-video helper cards | `Explore` -> `Resources` filter & contextual lesson links (same `CURATED_RESOURCES` IDs) |
| `F1` | Format preference | Onboarding & `ProfileMenu` Settings preference record (never locks content) |
| `F2` | One daily quest | `Home` -> Compact optional Daily Quest card (untimed alternative, no streak penalties) |
| `F3` | Resources | `Explore` -> `Resources` filter + Save to `My Learning` |

**Held / Excluded Verification:**
- **Held (`#23`):** Anonymous `"I'm lost here"` signal remains disabled (`logLostSignal` no-op; no UI trigger rendered; asserted absent in `m5-corrected-flow.test.tsx` and `p2-ux-and-scrub.test.tsx`).
- **Excluded (`#03`, `#05`, `#12`, `#17`, `#18`, `#19`, `#24`, `#26`):** Formula notebook, standalone commute audio player, exam mapper, error-to-math finder, mandatory by-hand mini-task module, bug hunt, partner check-in, and QR revision remain absent from the UI.

---

## 6. Content Coverage, Gaps & Public Scrubbing

- **Stable Published Lessons (10):** `partial-derivatives`, `chain-rule`, `matrix-mult-transpose`, `dot-product-projections`, `variance-covariance`, `eigen-basics`, `log-probability`, `gradient-descent`, `eigenvalues-pca`, and `softmax-cross-entropy` remain intact with all interactive simulations, X-Ray specs, and topic checks.
- **Documented Content Gaps (Unpublished Lessons):** While the initial cross-topic assessment screens broader areas (Linear vs. Nonlinear Functions, Conditional Probability, Overfitting & Bias-Variance) and domain concepts exist in the catalog, full dedicated interactive lessons/simulators for **SVD / QR / Cholesky / Pseudo-inverse**, **Constrained Optimization / Lagrange Multipliers / Hessians**, **Conditional Probability & Bayes' Theorem**, **Hypothesis Testing & Linear Regression**, **Overfitting & Bias-Variance**, and **Classical ML / Deep Learning / Transformer / XAI architectures** are **not yet authored as reviewed lessons**. When flagged, the recommendation engine honestly discloses the gap and directs learners to the nearest published foundational lesson instead of fabricating stub content.
- **Public Output Scrubbing:** Institutional branding, student IDs, scheme labels, fixed term/semester mappings, year-of-study tags, and official-curriculum wording were removed across `student-portal/src`, `faculty-portal/src`, `README.md`, `SETUP.md`, `docs/concepts_brief.md`, and `docs/designs/math-to-ml.md` (verified via automated scan in `p2-ux-and-scrub.test.tsx`). Internal coverage notes in `docs/private/` remain excluded via `.gitignore`.

---

## 7. Changed & Added Files Inventory

### Added Files
- `docs/personalization/ARCHITECTURE.md` — Stage 0 audit, button consolidation map, feature traceability, rollback notes
- `docs/personalization/HANDOFF_REPORT.md` — This developer handoff report
- `student-portal/src/lib/personalization/{types,concepts,itemBank,selector,evidence,engine,recommend,migrate}.ts` — Canonical personalization engine, DAG, reviewed item bank, deterministic selector, evidence state reducer, recommendations, and safe legacy migration
- `student-portal/src/lib/learning/searchCatalog.ts` — Shared canonical search across topics, concepts, aliases, notation, operators, and resources
- `student-portal/src/components/assessment/AssessmentEngine.tsx` — Unified accessible 1-item-per-screen adaptive assessment UI with lock notice, unknown/confidence tracking, save/resume, pre-submit review, and post-submit profile
- `student-portal/src/tests/p1-personalization-engine.test.ts` — 36 unit tests covering DAG acyclicity, adaptive branching, no duplicate items, `"I don't know"` & confidence separation, conservative states, and prerequisite-aware recommendations
- `student-portal/src/tests/p2-ux-and-scrub.test.tsx` — 7 tests covering institutional/academic-scheme scrubbing across source/docs, cross-user migration rejection, 3-dest shell/ProfileMenu, mutually exclusive Home CTAs, Explore search/resource saving, and hidden learner developer controls
- `student-portal/supabase/migrations/002_personalization_profile.sql` — Additive Postgres migration adding `learning_profile` jsonb, `saved_resource_ids` text[], and expanded `assessment_attempts.kind` check (`initial_profile`, `topic_diagnostic`, `independent_check`, `practice`)

### Modified Files
- `.gitignore`, `README.md`, `SETUP.md`, `docs/concepts_brief.md`, `docs/designs/math-to-ml.md`
- `faculty-portal/src/app/layout.tsx`, `faculty-portal/src/components/{CommandPalette,LeftRail}.tsx`, `faculty-portal/src/components/dashboard/{MathFamilyTree,StudentDashboard}.tsx`, `faculty-portal/src/components/faculty/{FacultyPortalApp,FacultyStarterKit}.tsx`, `faculty-portal/src/components/studio/{DiagnosticModal,MathCodeXRay,TopicStudio}.tsx`, `faculty-portal/src/data/{curriculum,facultyMappings}.ts`
- `student-portal/src/types/portal.ts`, `student-portal/src/context/PortalContext.tsx`
- `student-portal/src/app/{layout,page}.tsx`, `student-portal/src/app/api/{groq,profile}/route.ts`
- `student-portal/src/lib/{groqClient,groqPrompt}.ts`, `student-portal/src/data/{curriculum,facultyMappings,resources}.ts`
- `student-portal/src/components/{CommandPalette,LeftRail}.tsx`, `student-portal/src/components/dashboard/{HomeDashboard,MathFamilyTree,MyLearningView,TopicSelectorHub}.tsx`, `student-portal/src/components/onboarding/OnboardingFlow.tsx`, `student-portal/src/components/quiz/{CapabilityQuiz,MasteryQuiz}.tsx`, `student-portal/src/components/learning/RepairPlanView.tsx`, `student-portal/src/components/resources/TeachingKitView.tsx`, `student-portal/src/components/review/ReviewTabPanel.tsx`, `student-portal/src/components/settings/SettingsView.tsx`, `student-portal/src/components/studio/{MathCodeXRay,TopicStudio}.tsx`, `student-portal/src/components/tutor/GroqTutorPanel.tsx`
- `student-portal/supabase/migrations/001_initial_schema.sql`
- `student-portal/src/tests/{m1.test.ts,m2.test.tsx,m3.test.tsx,m4.test.tsx,m5-corrected-flow.test.tsx}` & `student-portal/e2e/corrected-flow.spec.ts`

---

## 8. Accessibility & Responsive Verification Summary

- **Keyboard & Focus Management:** Implemented `role="dialog"` / Escape close & trigger focus restoration for `TutorDrawer`, `ProfileMenu`, and `GroqApiKeyModal`; keyboard-accessible assessment radio choices, confidence toggles, X-Ray token tabs/buttons, simulator numeric inputs alongside sliders, and `MathFamilyTree` list view. Verified keyboard traversal across Welcome/Assessment/Navigation in Playwright.
- **No Compulsory Timers & Screen Reader Consideration:** Initial assessment and quick checks default to `untimed`; optional timer displays elapsed/remaining time visually without live `aria-live` tick spam. Locked prior adaptive answers remain inspectable in read-only mode with an explicit explanatory notice.
- **Mobile & Narrow Viewport:** Playwright verified zero horizontal document overflow (`scrollWidth <= innerWidth`) across desktop and mobile viewports at `320px`, `375px`, and `768px` widths with wide equations/code scrolling inside contained panels.
- **Honest Verification Boundary:** Full manual screen-reader (NVDA/VoiceOver/JAWS) walkthroughs, automated `axe-core` contrast sweeps across every state, and real-learner think-aloud usability sessions remain pending and are **not** claimed complete as WCAG conformance or learning-gain proof.

---

## 9. Verification Commands & Observed Results

All commands below ran sequentially on `feat/personalized-minimal-ux` after the final code edit:

| Check | Command | Result | Notes / Mock vs. Live Boundary |
|---|---|---|---|
| **TypeScript (`student-portal`)** | `npx tsc --noEmit` | **Exit 0** (0 errors) | Local full typecheck |
| **ESLint (`student-portal`)** | `npm run lint` | **Exit 0** (0 errors, 0 warnings) | Local lint check |
| **Vitest (`student-portal`)** | `npm test` (`vitest run`) | **Exit 0** — **8 files passed**: **117 passed \| 2 skipped (119 total)** | `p1-personalization-engine.test.ts` (36 passed), `p2-ux-and-scrub.test.tsx` (7 passed), `m1.test.ts` (17 passed), `m2.test.tsx` (9 passed), `m3.test.tsx` (19 tests \| 2 pre-existing skipped), `m4.test.tsx` (10 passed), `m5-corrected-flow.test.tsx` (19 passed), `m6-supabase-pilot.test.ts` (2 passed). Tutor fetch tests in `m3`/`m4` use `vi.spyOn(globalThis, 'fetch')` mocks. |
| **Faculty Portal TypeScript & Build** | `npx tsc --noEmit && npm run build` | **Exit 0** | Built static routes (`/`, `/_not-found`) cleanly |
| **Student Portal Static Export** | `$env:STATIC_EXPORT='true'; npm run build` | **Exit 0** | Static output built cleanly via `scripts/build-portal.mjs` |
| **Student Portal Server Build** | `npm run build` | **Exit 0** | Built App Router (`/`, `/_not-found`) plus all 7 dynamic API routes (`/api/attempts`, `/api/attempts/[id]/answers`, `/api/attempts/[id]/submit`, `/api/groq`, `/api/groq/status`, `/api/profile`, `/api/quest/today`) |
| **Playwright E2E (Production Server)** | `$env:PW_USE_PROD='1'; npm run test:e2e` | **Exit 0** — **3 passed (21.2s)** (`msedge`) | Verified against `next start -p 3000`: (1) Welcome -> Goals -> Adaptive Initial Assessment (`"I don't know"` + save/reload resume) -> Home WHY; (2) 3-dest nav, Explore without personalization, Resources filter + Save to My Learning, Topic Learn/Practice, Tutor Drawer & Independent Check; (3) `320px`/`375px`/`768px` zero horizontal overflow, keyboard navigation, and pilot account isolation. No manually captured screenshots saved. |

### Unverified Live Integrations
- **Live Groq API inference:** Not invoked with a live `GROQ_API_KEY` during this run (`m3`/`m4` mocked HTTP responses). Outage/missing-key fallback paths and request validation were verified.
- **Live Supabase database/auth instance:** Migrations (`001_initial_schema.sql`, `002_personalization_profile.sql`) and server route builds compiled, while live hosted Supabase execution was not run in this environment.

---

## 10. Known Limitations, Rollback Plan & Next Steps

### Known Limitations
1. **Non-blocking React Dev/Test Warning:** Vitest (`jsdom`) logs a non-blocking React stderr warning (`Encountered two children with the same key`) on `gradient-descent` / `matrix-mult-transpose` inside `TopicStudio` when a curated prerequisite/resource list repeats a key; functionality and assertions pass without failure.
2. **Screenshots:** Automated Playwright assertions passed at desktop and mobile viewports (`320/375/768px`), but standalone reference screenshot artifacts were not exported.
3. **Formative Usability & Content Depth:** Only the 10 core interactive math topics are authored as full lessons; advanced gaps listed in Section 6 need dedicated content authoring before exposure.

### Rollback Instructions
1. All refinement commits reside strictly on `feat/personalized-minimal-ux` off `bb09845`.
2. Persisted `PortalContext` state preserves legacy `capabilityProfiles`, `masteryResults`, and `nodeMastery` maps alongside additive `learningProfile`, `conceptEvidence`, and `assessmentAttempts` fields.
3. To roll back code cleanly without corrupting pre-existing browser progress:
   ```bash
   git checkout main
   ```
   (Or revert the feature commit(s) on `feat/personalized-minimal-ux` prior to merge.) On Supabase deployments, `002_personalization_profile.sql` only adds columns (`learning_profile`, `saved_resource_ids`) and broadens a check constraint, remaining backward-compatible if unused.

### Recommended Next Steps
1. Run an `axe-core` audit plus manual NVDA/VoiceOver screen-reader pass across `AssessmentEngine`, `MathCodeXRay`, `MathFamilyTree`, and `TutorDrawer`.
2. Smoke-test `/api/groq` and `/api/profile` + `002_personalization_profile.sql` on a preview environment with real Supabase & Groq credentials.
3. Conduct a 5–8 learner think-aloud usability pilot evaluating initial assessment clarity, WHY comprehension, `"I don't know"` trust, and mobile navigation before merging to `main`.
4. Author & review full interactive units for high-demand unpublished gaps (starting with Conditional Probability and Overfitting / Bias-Variance).
