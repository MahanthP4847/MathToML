# Technical Design Document: MATH to ML 🔺️ Interactive Portal

* **Author:** Prajwal (USN: 1RV25CI128) — Team: Jairaj S, Mahanth P, Prajwal, Ram Nithish D | Mentor: Dr. K. Viswavardhan Reddy (Dept. of CSE - AIML, RV College of Engineering)
* **Date:** 2026-12-08
* **Status:** Drafted & Ready for Implementation
* **Predecessor Brief:** [concepts_brief.md](../../concepts_brief.md)

---

## 1. The Problem, Overview, Goals & Non-Goals

### The Problem
Undergraduate AI/ML students frequently pass Sem 1/2 engineering math courses yet struggle when those same concepts reappear in Sem 3+ ML courses behind unfamiliar notation ($\theta, \nabla_\theta J, \Sigma, \mathbf{W}^T$) and high-level library calls (`model.fit()`, `loss.backward()`). Without an on-demand bridge between prerequisite intuition, visual geometry, and explicit array math, students fall back to fragmented video searches and rote memorization while hesitation stops many from asking doubts in class.

### Overview
**MATH to ML 🔺️** is a client-only Next.js + TypeScript learning portal built around a light, Linear/Stripe-inspired interface (`#F8FAFC` canvas, `#FFFFFF` cards, `1px solid #E2E8F0` hairline borders, `#4F46E5` brand accent). It connects three views via a collapsible left rail and a `Cmd+K` command palette:
1. **Student Dashboard (3-Tier Bento Grid):** Pulse KPIs, 10-node React Flow Math Family Tree, diagnostic-driven "Fix Only What You Forgot" checklist, sentence-chunked Web Speech audio recap player, and tabbed reinforcement cards.
2. **Interactive Topic Studio:** 5-Minute Diagnostic Modal, Color-Matched KaTeX-to-NumPy X-Ray (with Symbol-to-Plain-English popovers and `+` expandable algebra steps), live "What If" SVG curve & tensor/matrix shape visualizers, and a floating bottom bar for anonymous "I'm Lost Here" pulses and a "Concept & Viva Prep" drawer.
3. **Faculty Starter Kit (Role Toggle):** Searchable 1st-year-math-to-3rd-year-ML notation mapping table and live Class Confusion Heatmap.

### Goals & Non-Goals
* **Goals:** Deliver full interactive Topic Studios for *Gradient Descent* and *Eigenvalues & PCA*, a lighter prerequisite-linked preview studio for *Softmax & Cross-Entropy*, complete `localStorage` persistence for diagnostic calibration and anonymous doubt telemetry, and zero-jitter visual stability.
* **Non-Goals:** Backend API/database, authentication, arbitrary server-side Python execution, multi-iframe video embeds, or full textbook archives.

---

## 2. Technical Architecture & Data Flow

```mermaid
flowchart LR
  LS["localStorage Store (PortalState)"] <--> Context["PortalProvider (React Context + Reducers)"]
  Context --> Rail["Collapsible Left Rail + Cmd+K Palette"]
  Context --> Dash["Student Dashboard (Bento Grid)"]
  Context --> Studio["Interactive Topic Studio"]
  Context --> Faculty["Faculty Starter Kit"]

  Dash -->|Launch Quiz| Modal["5-Min Diagnostic Modal"]
  Modal -->|Update Mastery & Gaps| Context
  Dash -->|Select Node / Fix Gap| Studio
  Studio -->|Hover/Click Token| XRay["KaTeX <-> NumPy X-Ray Sync"]
  Studio -->|Flag Step/Symbol| Context
  Context -->|Live Confusion Counts| Faculty
```

### 2.1 Core Data Schema (TypeScript Interfaces)

All static curriculum content and interactive client state conform to strict TypeScript interfaces defined in `src/types/portal.ts`:

```ts
export type NodeKind = 'ml-target' | 'math-foundation';
export type TopicDepth = 'full' | 'preview';
export type MasteryStatus = 'unchecked' | 'needs-refresh' | 'solid';
export type XRayAccentHex = '#2563EB' | '#059669' | '#D97706' | '#DB2777';

export interface MathSymbolGlossary {
  id: string;
  latex: string;
  plainEnglish: string;
  sem1Equivalent: string;
  meaningInCode: string;
}

export interface ExpandableAlgebraStep {
  id: string;
  label: string;
  collapsedLatex: string;
  expandedStepsLatex: string[];
  explanation: string;
}

export interface LearningLadder {
  simpleRule: { title: string; latex: string; summary: string };
  numericalExample: { title: string; input: string; calculationLatex: string; output: string };
  visualIntuition: { title: string; caption: string; takeaway: string };
  realWorldAI: { title: string; domain: string; summary: string };
}

export interface VideoHelperCard {
  id: string;
  title: string;
  creator: string;
  duration: string;
  url: string;
  timestamps: Array<{ time: string; label: string }>;
}

export interface AudioRecapScript {
  id: string;
  title: string;
  durationLabel: string;
  audioUrl?: string; // Optional static fallback; primary playback uses chunked Web Speech TTS
  segments: Array<{ id: string; text: string; visualCue: string }>;
}

export interface MathCodePair {
  tokenId: string;          // Stable token identifier shared across KaTeX segment and code line
  label: string;            // Short human-readable concept tag (e.g., "Learning Rate Step")
  katexFragment: string;    // Exact KaTeX expression segment
  pythonLines: number[];    // 1-based line numbers in the NumPy implementation
  accentHex: XRayAccentHex; // Strictly one of #2563EB, #059669, #D97706, #DB2777
  plainEnglish: string;     // Inline step-by-step explainer copy
  sem1Bridge: string;       // Explicit link back to 1st-year Calculus / Linear Algebra
}

export interface DiagnosticQuestion {
  id: string;
  prerequisiteNodeId: string; // Maps 1:1 to a math-foundation TopicNode
  prompt: string;
  latexPrompt?: string;
  options: string[];
  correctIndex: number;
  remediationSummary: string; // Shown in 2-min targeted recap when answered incorrectly
}

export interface DiagnosticQuiz {
  id: string;
  topicId: string;
  estimatedMinutes: number;
  questions: [DiagnosticQuestion, DiagnosticQuestion, DiagnosticQuestion]; // Strictly 3 questions
}

export interface VivaCard {
  id: string;
  question: string;
  trapAnswer: string;
  intuitionAnswer: string;
}

export interface TopicNode {
  id: string;
  title: string;
  shortTitle: string;
  kind: NodeKind;
  depth: TopicDepth;
  semesterTag: string;      // e.g., "Sem 1 • Calculus" or "Sem 4 • Core ML"
  prerequisites: string[];  // IDs of parent math-foundation nodes
  position: { x: number; y: number }; // Deterministic layout coordinates for React Flow
  summary: string;
  mathSymbols: MathSymbolGlossary[];
  expandableSteps: ExpandableAlgebraStep[];
  ladder: LearningLadder;
  audioRecap: AudioRecapScript;
  videoCards: VideoHelperCard[];
  mathCodePairs: MathCodePair[];
  numpyCode: string[];      // Line array for exact 1-based line mapping
  pytorchCode?: string[];   // Optional read-only comparison tab
  vivaCards: VivaCard[];
}
```

### 2.2 Graph Topology (10 Nodes Total)
* **7 Sem 1/2 Foundation Nodes (`math-foundation`):**
  1. `partial-derivatives` (*Partial Derivatives*)
  2. `chain-rule` (*Chain Rule*)
  3. `matrix-mult-transpose` (*Matrix Multiplication & Transpose*)
  4. `dot-product-projections` (*Dot Product & Projections*)
  5. `variance-covariance` (*Variance & Covariance Matrix*)
  6. `eigen-basics` (*Eigenvalues & Eigenvectors*)
  7. `log-probability` (*Logarithms & Probability Distributions*)
* **3 ML Target Nodes (`ml-target`):**
  1. `gradient-descent` (**Full Depth**) ← `partial-derivatives`, `chain-rule`, `matrix-mult-transpose`
  2. `eigenvalues-pca` (**Full Depth**) ← `dot-product-projections`, `variance-covariance`, `eigen-basics`
  3. `softmax-cross-entropy` (**Preview Depth**) ← `log-probability`, `partial-derivatives`, `chain-rule`

### 2.3 Interactive State & Persistence (`localStorage`)

All interactive state is persisted under a versioned `localStorage` key (`math_to_ml_portal_v1`) via a single React Context provider (`src/context/PortalContext.tsx`) with safe SSR hydration guards:

```ts
export interface LostSignalEvent {
  id: string;
  topicId: string;
  stepId: string;
  symbol: string;
  timestamp: string;
}

export interface PortalState {
  role: 'student' | 'faculty';
  activeView: 'dashboard' | 'studio' | 'faculty';
  selectedTopicId: string;
  nodeMastery: Record<string, MasteryStatus>;
  completedDiagnostics: string[];
  diagnosticHistory: Record<string, { score: number; missedNodeIds: string[]; timestamp: string }>;
  streakDays: number;
  lostSignals: LostSignalEvent[]; // Pre-seeded with realistic baseline counts + live appends
  sidebarCollapsed: boolean;
}
```

* **Dynamic Diagnostic Calibration:** Submitting a `DiagnosticQuiz` evaluates each of the 3 questions independently. For every question mapped to `prerequisiteNodeId`:
  * `0/1` sets `nodeMastery[prerequisiteNodeId] = 'needs-refresh'` (renders **Amber** on the React Flow Family Tree and inserts the node into the Dashboard "Fix Only What You Forgot" queue).
  * `1/1` sets `nodeMastery[prerequisiteNodeId] = 'solid'` (renders **Emerald**).
  * In the Topic Studio, passing a 1-question verification card inside the Viva/Fix drawer promotes a `'needs-refresh'` node back to `'solid'` in real time.
* **Readiness Score & Gap Count:** Computed directly from `nodeMastery` across the 7 foundation nodes (`solidCount / 7 * 100`, capped cleanly with deterministic sparkline history updated on diagnostic submissions).
* **Confusion Signal Telemetry:** Clicking **"I'm Lost Here"** appends a `LostSignalEvent` to `state.lostSignals`, immediately incrementing the badge count in Topic Studio and updating the aggregated **Class Confusion Heatmap** in the Faculty Starter Kit view.

### 2.4 Zero-Jitter UX & Design Invariants
1. **Surface & Color Discipline (90 / 8 / 2):**
   * App background fixed at `#F8FAFC`; every card/panel uses `#FFFFFF` with `1px solid #E2E8F0` hairline borders and zero heavy drop shadows.
   * Primary text `#0F172A`, secondary text `#64748B`, brand indigo `#4F46E5`.
   * X-Ray accent hexes (`#2563EB`, `#059669`, `#D97706`, `#DB2777`) are strictly isolated to synchronized KaTeX tokens, matching code line gutters, and inline explainer badges.
2. **Tabular Numeric Stability (`tabular-nums`):**
   * Applied via Tailwind `tabular-nums` (`font-variant-numeric: tabular-nums`) on KPI counters, audio recap timers, diagnostic countdowns, matrix dimension badges `(N, d)`, and all live "What If" slider readouts so numbers never horizontally jitter while dragging sliders.
3. **Deterministic Motion:**
   * Tabbed reinforcement switcher uses Framer Motion `layoutId="tier3-active-pill"` with `{ type: "spring", stiffness: 420, damping: 34 }`.
   * Slide-over drawers (Concept & Viva Prep, 5-Min Diagnostic Modal, Symbol Explainer) use fixed-width containers with spring transitions and stable layout heights so underlying Bento/Studio grids never reflow during interaction.

---

## 3. Alternatives Considered

* **Alternative 1: Backend Postgres + Next.js API routes for diagnostics and "I'm Lost Here" telemetry.**
  * *Rejected by author:* Adds server/database setup friction and deployment dependencies for a student UX prototype. Client-side `localStorage` with pre-seeded baseline telemetry demonstrates the complete feedback loop instantaneously.
* **Alternative 2: Parsing arbitrary LaTeX strings at runtime to attach hover listeners via DOM mutation.**
  * *Rejected by author:* KaTeX DOM spans vary across fractions, subscripts, and matrices, causing fragile selectors. Structured equation segment arrays paired with explicit `MathCodePair.tokenId` bindings ensure deterministic highlighting.
* **Alternative 3: Full interactive simulators for all 3 ML topics in v1.**
  * *Rejected by author:* Authoring deep interactive math physics for 3 modules dilutes visual polish. Full interactive depth on *Gradient Descent* and *Eigenvalues & PCA*, plus a prerequisite-linked preview for *Softmax & Cross-Entropy*, hits every learning loop stage cleanly.

---

## 4. Detailed Implementation Plan

All application code lives under `./math-to-ml/` (Next.js App Router, TypeScript, Tailwind CSS):

| File Path | Rationale |
| :--- | :--- |
| `math-to-ml/package.json` | Next.js, React, TypeScript, Tailwind CSS, `framer-motion`, `katex`, `@xyflow/react`, `lucide-react`, `cmdk`. |
| `math-to-ml/src/types/portal.ts` | Canonical TypeScript interfaces (`TopicNode`, `DiagnosticQuiz`, `MathCodePair`, `PortalState`, `LostSignalEvent`). |
| `math-to-ml/src/data/curriculum.ts` | Complete 10-node prerequisite graph, KaTeX-to-NumPy X-Ray pairs, expandable algebra steps, 4-step ladders, audio transcripts, video cards, viva cards, and 3-question diagnostic quizzes. |
| `math-to-ml/src/data/facultyMappings.ts` | Searchable 1st-year Engineering Math ↔ 3rd-year AI/ML terminology alignment dataset + baseline confusion seed events. |
| `math-to-ml/src/context/PortalContext.tsx` | `localStorage`-backed client state provider managing navigation, diagnostics calibration, gap queue, confusion signals, and role toggle. |
| `math-to-ml/src/components/MathText.tsx` | Safe KaTeX renderer supporting inline/block math and interactive `MathCodePair` token segments. |
| `math-to-ml/src/components/LeftRail.tsx` | Collapsible left navigation rail with view switches, topic quick-links, Student/Faculty toggle, and reset-demo control. |
| `math-to-ml/src/components/CommandPalette.tsx` | `Cmd+K` / `Ctrl+K` `cmdk` search modal across topics, prerequisite nodes, math symbols, and quick actions. |
| `math-to-ml/src/components/dashboard/StudentDashboard.tsx` | 3-Tier Bento Grid: Tier 1 Pulse KPIs (with SVG sparkline), Tier 2 Math Family Tree (`@xyflow/react`) + Fix Queue + Audio Player, Tier 3 tabbed `layoutId` reinforcement deck. |
| `math-to-ml/src/components/dashboard/MathFamilyTree.tsx` | Interactive 10-node React Flow graph with reverse-trace highlighting and live Emerald/Amber/Slate status badges. |
| `math-to-ml/src/components/dashboard/AudioRecapPlayer.tsx` | Sentence-chunked Web Speech API (`speechSynthesis`) player with animated waveform, timer fallback, and auto-highlighting transcript. |
| `math-to-ml/src/components/dashboard/RealLifeHooks.tsx` | Interactive "Where Is This Used?" 3-minute mini-demos (Face Unlock similarity, Cosine music matcher, Braking loss curve). |
| `math-to-ml/src/components/studio/TopicStudio.tsx` | Split-pane learning workspace combining X-Ray, Symbol-to-Plain-English popovers, `+` algebra expanders, interactive sliders, matrix visualizers, and floating bottom bar. |
| `math-to-ml/src/components/studio/MathCodeXRay.tsx` | Color-matched KaTeX-to-NumPy (plus read-only PyTorch tab) X-Ray with synchronized hover/click state and inline bridge explainer. |
| `math-to-ml/src/components/studio/InteractiveSimulator.tsx` | Live SVG curve + matrix shape block visualizers for *Gradient Descent* and *Eigenvalues & PCA* with `tabular-nums` sliders. |
| `math-to-ml/src/components/studio/DiagnosticModal.tsx` | 5-Min 3-question diagnostic modal computing per-prerequisite mastery and surfacing targeted 2-minute visual recaps on missed items. |
| `math-to-ml/src/components/studio/VivaDrawer.tsx` | Framer Motion spring slide-over drawer for Concept-Check re-verification and "Why This Behavior?" lab viva cards. |
| `math-to-ml/src/components/faculty/FacultyStarterKit.tsx` | Searchable terminology mapping table + live Class Confusion Heatmap aggregated from `localStorage` signals. |
| `math-to-ml/src/app/layout.tsx` & `globals.css` | Inter + JetBrains Mono fonts, KaTeX stylesheet, `#F8FAFC` canvas styling, and `tabular-nums` utilities. |
| `math-to-ml/src/app/page.tsx` | Main application shell wiring `PortalProvider`, Left Rail, `Cmd+K` palette, and the three core views. |
