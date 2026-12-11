# Math-to-ML Bridge — Stage 0 Inventory, Consolidation Map & Architecture

## 1. Control & Feature Inventory (Before Refinement)

Audited against `student-portal/src/` at branch base `bb09845`.

### 1.1 Global Navigation & Shell
| Component | Control / Element | Action / Route | Test Refs | Consolidation Plan |
|---|---|---|---|---|
| `LeftRail.tsx` | `Home` | `setActiveStage('home')` | `data-testid="nav-home"` | **Keep** (1 of 3 primary destinations) |
| `LeftRail.tsx` | `Explore` | `setActiveStage('topics')` | `data-testid="nav-explore"` | **Keep** (1 of 3 primary destinations) |
| `LeftRail.tsx` | `My Learning` | `setActiveStage('my-learning')` | `data-testid="nav-my-learning"` | **Keep** (1 of 3 primary destinations) |
| `LeftRail.tsx` | `Resources` | `setActiveStage('resources')` | `data-testid="nav-resources"`, `e2e` | **Remove from top nav** → moved into Explore (`Resources` filter) + My Learning (`Saved resources`); keep `'resources'` stage alias redirecting to Explore resources tab |
| `LeftRail.tsx` | `Settings` | `setActiveStage('settings')` | `data-testid="nav-settings"` | **Remove from top nav** → moved into Profile Menu in shell/rail footer |
| `LeftRail.tsx` | `Daily Quest` | `setActiveStage('daily-quest')` | `data-testid="nav-daily-quest"`, `e2e` | **Remove from top nav** → reachable from compact Daily Quest card on Home |
| `LeftRail.tsx` | `Search topics...` (`⌘K`) | `setCommandPaletteOpen(true)` | — | **Keep 1 search trigger** (header or rail, backed by canonical `searchCatalog`) |
| `LeftRail.tsx` | `Sign Out` | `logout()` | `data-testid="sign-out-btn"`, `m2`, `e2e` | **Move into Profile Menu** (keep accessible trigger / `data-testid="sign-out-btn"`) |
| `MobileBottomNav` | 5 tabs (`Home`, `Explore`, `My Learning`, `Resources`, `Settings`) | `setActiveStage(...)` | — | **Consolidate to 3 tabs**: `Home`, `Explore`, `My Learning` |
| `app/page.tsx` | Top bar `Search math or ML...` | `setCommandPaletteOpen(true)` | — | **Single canonical search trigger** (avoid two competing search triggers) |

### 1.2 Home (`HomeDashboard.tsx`)
| Control / Widget | Action | Test Refs | Consolidation Plan |
|---|---|---|---|
| `AcademicProfile.catalogLabel` (year/term label) | Display | — | **Remove** institutional/term-scheme strings |
| Primary Hero (returning) | 3 buttons: `Resume Learning`, `View Repair Plan`, `Topic Overview` | `home-resume-btn` | **Single primary CTA**: `Continue learning` (or `Resume assessment`) + 1 evidence-based WHY sentence + discreet `View full profile` link |
| Primary Hero (new) | 2 buttons: `Find a Topic`, `Open Gradient Descent Overview` | `home-explore-cta`, `home-gd-quickstart`, `m4`, `e2e` | **Welcome / Unpersonalized**: 1 primary CTA `Personalize my learning` + discreet text link `Explore without personalization` |
| Secondary Card 1 | `Optional Daily Quest` (`Start/Resume/Review Quest`) | `home-daily-quest-btn` | **Keep** compact optional Daily Quest below primary card |
| Secondary Card 2 | `Your Recorded Checks` (`Open My Learning`, `Browse Resources`) | — | **Remove** duplicate progress/shortcut card (canonical profile lives in My Learning) |

### 1.3 Onboarding (`OnboardingFlow.tsx`)
| Control / Field | Issue | Consolidation Plan |
|---|---|---|
| Year of Study & Academic Term selectors | Institutional academic scheme mapping | **Remove completely** |
| Official curriculum scheme copy | Uses course-scheme & academic mapping wording | **Remove completely** |
| `Preferred Content Formats` & `Default Timing Mode` | No learning goal, no cross-topic initial assessment | **Replace** with `Personalize my learning`: Goal multi-select + optional format preference (worked examples / visual / video / text) -> launches initial cross-topic adaptive assessment (12–18 items) |
| `Skip preferences for now` | Skipped directly to empty Home | Keep discreet `Explore without personalization` link (goes to Explore without blocking content) |

### 1.4 Explore, Resources & CommandPalette
| Component | Duplication / Issue | Consolidation Plan |
|---|---|---|
| `TopicSelectorHub.tsx` | Has `Overview`, `Studio`, `5m Check` (3 buttons per card) | **1 primary action per card** (`Open topic`, opening unified Learn/Practice workspace); optional 5m Check remains contextual |
| `ResourcesHub.tsx` & `TeachingKitView.tsx` | Separate global stage + institution-branded kit + term tags | Integrate into Explore `Resources` filter using same `CURATED_RESOURCES` IDs; neutralize all institution/term labels; allow saving resources to My Learning |
| `CommandPalette.tsx` | Separate static filter list + 6 nav items + `Reset Progress` | Uses same canonical `searchCatalog` over topics, concepts, aliases, symbols, operators; 3 primary nav destinations only |

### 1.5 Topic Workspace (`TopicOverview.tsx`, `TopicStudio.tsx`, `MathStepsTab.tsx`, `MathCodeXRay.tsx`, `CodeToolsPanel.tsx`, `ReviewTabPanel.tsx`, `GroqTutorPanel.tsx`)
| Duplicated Feature | Duplicate Locations | Canonical Replacement |
|---|---|---|
| Topic switching | LeftRail / Explore + Studio header `mlTargets` pills (`GD`, `PCA`, `Softmax`) | Remove Studio header `mlTargets` switcher; Explore is canonical catalog, header has compact `Math you need` prerequisite links with `Back to [origin]` |
| Workspace navigation | `TopicOverview` + 5 Studio tabs (`Understand`, `Math & Steps`, `Code`, `Experiment`, `Review`) + `Repair Plan` | **2 main sections inside Topic Workspace: `Learn` and `Practice`** (`TopicOverview` redirects/merges cleanly into `Learn` with direct-link compatibility) |
| `"Where is this used?"` walkthrough | Rendered in `TopicOverview.tsx` AND duplicated in `LearningLadderView.tsx` | Single contextual section in **Learn** (4-step ladder step 4 + optional walkthrough disclosure) |
| Symbol translator (`#06`) | `MathStepsTab.tsx` AND `MathCodeXRay.tsx` (lines 281-340) | **Unified Math-to-Code Inspector** in **Learn** (single instance, click/keyboard accessible, no hover-only requirement) |
| Expandable math steps (`#10`) | `MathStepsTab.tsx` AND `MathCodeXRay.tsx` (lines 342-399) | Single expandable derivations block inside **Learn** |
| Formula-to-steps builder (`#16`) | `MathStepsTab.tsx` (reorder) AND `MathCodeXRay.tsx` (pipeline mode) | Single Formula-to-steps builder inside **Learn** (interactive reorder + linked token highlight) |
| Visual summary / equation / example | `LearningLadderView.tsx` AND `ReviewTabPanel.tsx` (`One-Page Visual Cheat Sheet`) | Single reviewed summary card / printable cheat sheet link inside **Learn** without duplicating prose |
| AI Tutor & Launchers | Always-open inline `GroqTutorPanel` + 3 `Ask AI Tutor` buttons in `MathCodeXRay` + `Request Optional AI Feedback` in `ReviewTabPanel` | **One contextual action `Ask about this`** (plus contextual prompts inside active X-Ray/Explain-Back) opening **one accessible Drawer / Mobile Sheet** (`TutorDrawer`); no model dropdown or API key button exposed to ordinary students (`showDeveloperControls={false}`); zero AI calls on token hover/click |
| Assessments | Separate `CapabilityQuiz.tsx` + `MasteryQuiz.tsx` + `DailyQuestView` | **One shared `AssessmentEngine` UI/engine** supporting `initial_profile`, `topic_diagnostic`, `independent_check`, and `practice`, with distinct attempt types & evidence semantics |

### 1.6 Feature Traceability (18 Retained + 3 Feedback + 8 Excluded + 1 Held)
- **Retained 18**:
  - `#01` 5-min quick check → `AssessmentEngine` (`topic_diagnostic`), contextually recommended in Learn/Practice/My Learning
  - `#02` Topic family tree & reverse search → `Explore` (`MathFamilyTree` graph + accessible list)
  - `#04` Targeted "fix only what you forgot" plan → `My Learning` (`RepairPlanView` / top 3 steps) + top 1 on `Home`
  - `#06` Plain-language symbol translation → `Learn` (Unified Math-to-Code Inspector)
  - `#07` Interactive what-if sliders → `Practice` (`InteractiveSimulator` with numeric inputs + data table)
  - `#08` One-page visual guide → `Learn` (printable visual guide linked to `CURATED_RESOURCES`)
  - `#09` Where is this used? demos → `Learn` (4-step ladder step 4 / inline application demo)
  - `#10` Expand math steps → `Learn` (expandable derivation disclosure)
  - `#11` Visual block-size/shape checker → `Learn` (Unified Math-to-Code Inspector / Shape Checker disclosure)
  - `#13` Matched equation and code → `Learn` (Unified Math-to-Code Inspector)
  - `#14` Under-the-hood step explainer → `Learn` (Unified Math-to-Code Inspector)
  - `#15` Contextual coding helper → `Learn` (Operator inspection in Unified Inspector + contextual Tutor Drawer)
  - `#16` Formula-to-steps builder → `Learn` (Derivation / Step Builder disclosure)
  - `#20` Four-step learning ladder → `Learn` (default opening sequence)
  - `#21` Explain-it-back check → `Practice` (self-check rubric + optional advisory AI feedback)
  - `#22` Conceptual why-question bank → `Practice` (Viva cards)
  - `#25` Generic teaching starter kit → `Explore` (`Resources` filter, read-only, institution-neutral)
  - `#27` Smart study-video helper cards → `Explore` (`Resources` filter) + contextual link in `Learn`
- **Feedback Requirements**:
  - `F1` Optional format preference → Personalize flow + Profile menu Settings
  - `F2` One optional daily quest → Compact card on `Home` (untimed option, no streaks)
  - `F3` Curated resources → `Explore` (`Resources` filter) + `My Learning` (`Saved resources`)
- **Held**: `#23` Anonymous "I'm lost here" signal → **Disabled** (`logLostSignal` remains no-op; no UI trigger)
- **Excluded (Must remain absent)**: `#03` formula notebook, `#05` standalone commute audio player (`audioRecap` unrendered), `#12` exam mapper, `#17` error-to-math finder, `#18` mandatory by-hand task, `#19` bug hunt, `#24` partner check-in, `#26` QR revision.

## 2. Persistence & Migration Strategy
- Local storage keys remain per-user (`math_to_ml_portal_v3_<studentId>`) with additive `learningProfile`, `conceptEvidence`, `assessmentAttempts`, and `savedResourceIds` fields (`version: 2`).
- Existing `capabilityProfiles`, `masteryResults`, `completedRepairUnits`, `dailyQuests`, and `visitedTopics` are preserved and safely projected into initial `conceptEvidence` on load without inventing unassessed evidence or leaking demo/anonymous data into real or supervised-pilot accounts.
- Supabase schema (`001_initial_schema.sql`) adds nullable/defaulted `learning_profile` jsonb column on `profiles` and accepts `'initial_profile'` / `'practice'` in `assessment_attempts` via additive `ALTER` / migration.

## 3. Rollback Plan
- All changes are isolated on branch `feat/personalized-minimal-ux` off `bb09845`.
- Existing data keys (`capabilityProfiles`, `masteryResults`, `nodeMastery`) remain populated alongside the new personalization model so reverting `git checkout main` leaves pre-existing stored user sessions readable without schema corruption.
