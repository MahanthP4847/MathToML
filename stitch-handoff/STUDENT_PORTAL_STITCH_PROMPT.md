# Google Stitch Prompt — Student Learning Portal (Blue Theme)

Copy and paste the prompt below directly into **Google Stitch** to iterate on the Student Portal UI:

---

Design a crisp, light-mode editorial EdTech web app called **"MATH to ML 🔺️ — Student Portal"** inspired by `lesanimals.digital/en/` and Linear/Stripe.

### Visual Direction & Color Palette (Blue)
- Canvas background: soft ice-blue `#F5F8FF`
- Card surfaces: pure white `#FFFFFF` with `1px solid #E2E8F0` / `blue-200` hairline borders (no heavy drop shadows)
- Primary ink: deep navy `#0B132B`, secondary text `#475569`
- Primary brand accent: Royal Blue `#2563EB` (with soft `#EFF6FF` pill washes)
- Typography: Inter for UI, JetBrains Mono for formulas/code/dimensions, strict `tabular-nums` on all scores, timers, and sliders
- Dark editorial footer: `#0B132B` with `#2563EB` CTA pill

### Layout Structure (2 Views via Collapsible Left Rail + Top Bar with `Cmd+K` & `Faculty Portal ↗`)

#### View 1: Student Dashboard
1. **Kinetic Editorial Hero:**
   - Top index tag `00 / STUDIO` + pill tags (`Linear Algebra`, `Calculus`, `NumPy X-Ray`, `5-Min Diagnostic`).
   - Oversized headline: `"Make AI Math"` + italic blue rotating keyword (`Visual. / Intuitive. / Transparent. / Effortless.`).
   - Primary dark pill button `"5-Min Check: Gradient Descent"` + secondary blue pill `"Enter Studio →"`.
   - Bottom horizontal ticker strip showing equations (`∇w L = (2/N) X.T @ (Xw - y) ◆ Σ v_k = λ_k v_k ◆ Z = X_centered @ V_k`).
2. **01 — Selected Flagship Modules (3-Column Staggered Editorial Showcase):**
   - `01 / FULL STUDIO`: **Gradient Descent**
   - `02 / FULL STUDIO`: **Eigenvalues & PCA** (slightly staggered downward `translate-y-2`)
   - `03 / PREVIEW`: **Softmax & Cross-Entropy**
   - Each card includes deliverable pills (`UX & Math`, `NumPy X-Ray`, `Live Sliders`) and circular `↗` button.
3. **Tier 1 — Oversized Pulse KPI Row (4 Cards):**
   - `Math Readiness` (`%` + SVG sparkline)
   - `Active Knowledge Gaps` (`+N` count + Amber/Emerald status pill)
   - `5-Min Quick Check` (`X/3 checked` + streak badge)
   - `Recommended Next` (topic title + Studio link)
4. **Tier 2 — 8 + 4 Split Core:**
   - **Left 8 Cols:** Interactive 10-node **Math Family Tree & Reverse Search** (7 Sem 1/2 math foundations connected to 3 ML topics, keyword search bar, ML reverse-trace pill filters, Emerald/Amber/Slate status badges).
   - **Right 4 Cols:** Dynamic **"Fix Only What You Forgot"** checklist + **3-Minute Commute Audio Recap** mini-player (play/pause, waveform bars, `1x/1.25x`, synced visual cue & transcript).
5. **Tier 3 — Action & Reinforcement Deck (`layoutId` Sliding Pill Tabs):**
   - Tab 1: **"Where Is This Used?" 3-Min Demos** (Face Unlock Eigenfaces slider, Music Mood Cosine Matcher, Autonomous Braking Gain).
   - Tab 2: **Smart Video Helper Cards** (creator, duration, prerequisite tags, clickable timestamp pills).
   - Tab 3: **1-Page Visual Cheat-Sheets** with `Print 1-Page Sheet` button and numbered `01–04` hover-expandable **4-Step Learning Ladder** rows (*Simple Math Rule → Small Numbers Example → Visual Intuition → Real AI/ML Use*).

#### View 2: Interactive Topic Studio
1. **5-Minute Pre-Lecture Quick Check Modal:** 3 targeted questions (1 per prerequisite); missing one marks the Family Tree node Amber and surfaces a 2-minute targeted visual recap.
2. **Color-Matched Math-to-Code X-Ray (Split Pane):**
   - Left: Interactive equation tokens + **Formula-to-Steps Builder** toggle + **Symbol-to-Plain-English** clickable popovers + `+` **Click-to-Expand Math Steps** + `"I'm Lost Here"` button.
   - Right: Explicit **NumPy** code (plus read-only **PyTorch Equivalent** tab) with tactile `Copy Code → Copied ✓` button, **Pop-Up Operator Helpers** (`@`, `.T`, `np.linalg.eigh`), and synchronized **"Under the Hood"** plain-English explainer card.
3. **Interactive "What If" Sliders & Visual Block-Size Checker:** Live sliders (Learning Rate `α`, Initial Weight `w0`, L2 Regularization `λ`, Batch `N`, Features `d`) updating an SVG loss curve + live aligned matrix blocks `(N, d) @ (d, 1) -> (N, 1)`.
4. **Floating Bottom Bar:** Tactile `"I'm Lost Here"` pulse counter + `"Concept & Viva Prep"` drawer trigger (containing *Gap Re-Check*, *Explain It Back in 60 Seconds* countdown timer + checkpoints, and *Why? Viva Bank* flip cards).

### Strict Exclusions (DO NOT INCLUDE)
No Growing Formula Notebook, no Old vs. New Exam Mapper, no Error-to-Math Clue Finder, no "Do It By Hand First" tasks, no "Spot Hidden Math" Bug Hunt, no 2-Min Partner Check-In, and no QR codes.
