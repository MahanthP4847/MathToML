# Math-to-ML Bridge — Product Overview & Brief

* **Date:** 2026-12-08

## Overview

Math-to-ML Bridge is an interactive web learning portal for students learning machine learning. It bridges foundational mathematics (Linear Algebra, Calculus, Probability, and Statistics) directly to AI/ML algorithms and Python/NumPy code at the exact moment of use.

Instead of presenting static textbook chapters or black-box `model.fit()` calls, the portal follows a targeted six-stage loop:
`Assess Knowledge → Identify Gaps → Trace Prerequisites → Learn Visually → Connect Math to Code → Practise & Reinforce`

The interface uses a light, minimal workspace organized around three main views (`Home`, `Explore`, `My Learning`) and a `Cmd+K` command palette:
1. **Home & My Learning:** Evidence-based recommendations, an interactive prerequisite map, a targeted "Fix Only What You Forgot" repair plan, and curated resources.
2. **Interactive Topic Workspace:** Contextual Quick Checks, a color-matched + numbered KaTeX-to-NumPy X-Ray with Symbol-to-Plain-English translators and `+` expandable algebra steps, interactive "What If" simulations with matrix shape checking, Viva cards, and Explain-It-Back checks.
3. **Teaching Kit View:** A searchable notation alignment table mapping foundational math symbols to AI/ML terminology.

## Analysis

* **Scope Discipline (Deep vs. Preview Modules):** Building bespoke KaTeX-to-code X-Rays, expandable algebra derivations, and interactive physics/matrix visualizers for three ML modules simultaneously carries high content-authoring risk. Full interactive depth is scoped to **Gradient Descent** and **Eigenvalues & PCA**, while **Softmax & Cross-Entropy** ships as a prerequisite-linked preview module (working 3-question diagnostic, Family Tree connections, and 4-Step Visual Cheat-Sheet).
* **KaTeX Tokenization Trade-off:** KaTeX produces nested DOM spans rather than semantic AST nodes, and arbitrary `\htmlId` injection breaks inside complex fractions or matrices. Authoring each equation as ordered structured segments paired with explicit `MathCodePair` token IDs guarantees deterministic hover/click synchronization with Python line numbers without fragile DOM queries.
* **Client-Only Media & Telemetry Realism:**
  * *Audio Recaps:* Chromium `window.speechSynthesis` silently pauses after ~15 seconds on long strings and returns empty voice lists in some environments. Chunking scripts sentence-by-sentence on `onend` with a timer-driven transcript fallback guarantees working playback everywhere.
  * *Video Helper Cards:* Heavy multi-iframe YouTube embeds inflate load time and fail offline; structured cards with timestamp pills and outbound links keep the workspace fast.
  * *Anonymous Doubt Signal:* Storing `{ topicId, stepId, symbol, timestamp }` events in `localStorage` (pre-seeded with baseline class counts) lets students log friction privately while giving the Faculty Starter Kit a live confusion heatmap with zero backend infrastructure.
* **Prerequisite Calibration:** Each 3-question diagnostic maps 1 question per prerequisite node of the selected ML topic. Scoring `0/1` flags that prerequisite **Amber (`Needs Refresh`)** and inserts it into "Fix Only What You Forgot"; scoring `1/1` or passing a Studio re-check marks it **Emerald (`Solid`)**.

## Goals vs. Non-Goals

* **In-Scope Goals:**
  * 10-node interactive React Flow prerequisite graph (3 ML targets + 7 foundational math units).
  * Full interactive Topic Studio for *Gradient Descent* and *Eigenvalues & PCA* (NumPy-first X-Ray + read-only PyTorch tab, `+` algebra step toggles, live sliders, live matrix dimension blocks).
  * Preview Topic Studio for *Softmax & Cross-Entropy* (Diagnostic, Family Tree integration, 4-Step Visual Cheat-Sheet).
  * Client-side `localStorage` persistence driving Readiness Score, Gap Count, Family Tree node badges, "Fix Only What You Forgot" queue, and Faculty Confusion Heatmap.
  * `Cmd+K` command palette, collapsible left rail, and Student/Faculty role toggle.
* **Out-of-Scope Non-Goals:**
  * Backend database, user authentication, or server-side Python execution.
  * Full textbook PDF archives or blank manual formula notebooks.
  * Multi-iframe embedded video players or static one-size-fits-all study roadmaps.
  * Custom interactive slider simulator for *Softmax & Cross-Entropy* in v1.

## Alternatives Weighed

* **Single-code-pane PyTorch only:** Rejected by author — `loss.backward()` hides matrix transposes and gradient dimensions (`X.T @ err`), reinforcing the exact black-box problem the portal aims to solve. NumPy-first with an optional read-only PyTorch tab keeps shapes explicit.
* **Equal interactive depth across all 3 topics in v1:** Rejected by author — splitting effort across three full simulators lowers polish on the two core demos (*Gradient Descent*, *Eigenvalues & PCA*). Scoping *Softmax & Cross-Entropy* as a diagnostic + cheat-sheet preview preserves the full 10-node graph without sacrificing studio quality.
* **Embedded YouTube iframes and static MP3 files:** Rejected by author — external video embeds add heavy bundle/network overhead and MP3 hosting adds asset pipeline complexity for a client-only prototype. Timestamped reference cards and chunked Web Speech TTS with transcript sync deliver instant responsiveness.

## Key Decisions & Staging for Next Steps

* **Workspace Layout:** Application source resides in `./math-to-ml/` (keeping the workspace root clean for `concepts_brief.md` and `docs/designs/`).
* **Golden Demo Flow:** Student takes the *Gradient Descent* 5-Min Quick Check -> misses *Chain Rule* -> sees *Chain Rule* turn Amber on the Math Family Tree and appear in "Fix Only What You Forgot" -> opens Topic Studio, inspects the color-matched Math-to-Code X-Ray and Learning Rate slider, logs an anonymous "I'm Lost Here" pulse (reflected in Faculty Heatmap), and passes a quick re-check to flip the node to Emerald.
* **Handoff to Technical Design (`docs/designs/math-to-ml.md`):** Define exact TypeScript interfaces (`TopicNode`, `DiagnosticQuiz`, `MathCodePair`), `localStorage` state schema, and zero-jitter UI invariants (`tabular-nums`, `1px solid #E2E8F0` surfaces on `#F8FAFC` canvas, Framer Motion springs).
