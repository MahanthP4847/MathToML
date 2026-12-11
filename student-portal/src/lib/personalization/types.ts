/**
 * Personalization domain types.
 *
 * Design rules (see docs/personalization/ARCHITECTURE.md):
 * - Concept IDs are canonical. Topic IDs (the 10 existing lesson topics) map 1:1 onto a subset of concepts.
 * - Outcome `unknown` ("I don't know") and `unanswered` are NOT incorrect and never count against a concept.
 * - Confidence and time are stored separately and never change correctness.
 * - Assisted responses are recorded but excluded from independent evidence.
 */

export type AssessmentKind =
  | 'initial_profile'
  | 'topic_diagnostic'
  | 'independent_check'
  | 'practice';

export type EvidenceState =
  | 'not_checked'
  | 'developing'
  | 'needs_review'
  | 'demonstrated_in_check';

export type KnowledgeArea =
  | 'algebra-functions'
  | 'linear-algebra'
  | 'calculus-optimization'
  | 'probability'
  | 'statistics'
  | 'ml-foundations'
  | 'notation'
  | 'math-to-code';

export type ItemDifficulty = 'foundation' | 'intermediate' | 'advanced';

export type LearningGoal =
  | 'understand-ml'
  | 'strengthen-math'
  | 'understand-implementation';

export type FormatPreference = 'worked-examples' | 'visual' | 'video' | 'text';

export type Confidence = 'unsure' | 'fairly_sure' | 'very_sure';

/** 'author-checked' = key recomputed by the author and asserted in unit tests; NOT independently reviewed by a second person. */
export type ReviewStatus = 'author-checked' | 'independently-reviewed';

export interface QuestionOption {
  id: string;
  label: string;
}

/** Internal scoring item. `correctOptionId` and `explanation` must not be sent to the browser before submission for trusted checks. */
export interface QuestionItem {
  id: string;
  version: string;
  primaryConceptId: string;
  skillTags: string[];
  difficulty: ItemDifficulty;
  objectiveId: string;
  allowedKinds: AssessmentKind[];
  prompt: string;
  latexPrompt?: string;
  options: QuestionOption[];
  correctOptionId: string;
  explanation: string;
  misconceptionTags?: string[];
  /** Broad-screening items are asked first (one per knowledge area). */
  broad?: boolean;
  /** Marks equivalent items so the selector never serves two of them in one attempt. */
  equivalenceGroup?: string;
  review: ReviewStatus;
}

/** Browser-safe projection of an item (no key, no explanation). */
export interface PublicQuestionItem {
  id: string;
  version: string;
  primaryConceptId: string;
  difficulty: ItemDifficulty;
  prompt: string;
  latexPrompt?: string;
  options: QuestionOption[];
}

export type ResponseOutcome = 'correct' | 'incorrect' | 'unknown' | 'unanswered';

export interface ResponseEvidence {
  itemId: string;
  itemVersion: string;
  conceptId: string;
  /** Option chosen, when the learner picked one. Kept so a draft can be restored. */
  selectedOptionId?: string;
  outcome: ResponseOutcome;
  confidence?: Confidence;
  /** True when the learner used help; assisted responses never count as independent evidence. */
  assisted: boolean;
  answeredAt: string;
  /** Milliseconds on the item. Stored separately; never used for scoring. */
  timeMs?: number;
}

export type AttemptStatus = 'in_progress' | 'submitted' | 'abandoned';

export interface AssessmentAttempt {
  id: string;
  ownerId: string;
  kind: AssessmentKind;
  topicId?: string;
  bankVersion: string;
  seed: string;
  /** Goals in force when the attempt started; selection is a pure function of these. */
  goals: LearningGoal[];
  /** Item IDs served so far, in order. */
  itemIds: string[];
  status: AttemptStatus;
  responses: ResponseEvidence[];
  startedAt: string;
  submittedAt?: string;
  /** Optional learner-requested timer. null/undefined = untimed (default). */
  timerSeconds?: number | null;
  maxItems: number;
  minItems: number;
  /** Items seen in earlier attempts; the selector prefers alternatives on retakes. */
  priorItemIds?: string[];
  /** True when the adaptive selector ran out of useful items or hit the limit (vs. the learner exiting early). */
  complete?: boolean;
}

export type InitialStatus = 'not_started' | 'in_progress' | 'partial' | 'completed' | 'skipped';

export interface ConceptEvidenceSummary {
  conceptId: string;
  state: EvidenceState;
  /** Distinct items whose latest independent outcome is correct. */
  correct: number;
  incorrect: number;
  /** Items answered "I don't know" (latest outcome). Not counted as incorrect. */
  unknown: number;
  /** Number of distinct scored items (correct + incorrect). */
  scored: number;
  attemptIds: string[];
  updatedAt?: string;
}

export interface LearningProfile {
  ownerId: string;
  goals: LearningGoal[];
  formatPreferences: FormatPreference[];
  initialStatus: InitialStatus;
  /** Attempt currently resumable (initial or other). */
  activeAttemptId?: string;
  lastTopicId?: string;
  lastSection?: 'learn' | 'practice';
  lastConceptId?: string;
  version: number;
}

export interface ConceptDef {
  id: string;
  name: string;
  area: KnowledgeArea;
  /** Plain-language one-liner shown in profile/recommendations. */
  blurb: string;
  aliases: string[];
  symbols: string[];
  operators: string[];
  /** Existing lesson topic for this concept, if a reviewed lesson is published. */
  topicId?: string;
  /** Direct prerequisite concept IDs. */
  prerequisites: string[];
}

export type RecommendationKind =
  | 'personalize'
  | 'resume_assessment'
  | 'learn'
  | 'check'
  | 'explore'
  | 'retest';

export interface Recommendation {
  kind: RecommendationKind;
  /** Short, evidence-based sentence explaining WHY. */
  reason: string;
  /** Compact evidence line, e.g. "0/2 on independent chain-rule questions". */
  evidenceLine?: string;
  conceptId?: string;
  topicId?: string;
  /** Present when the true blocker has no reviewed lesson yet. */
  unavailableNote?: string;
  /** Up to three immediate repair steps (My Learning). */
  steps: RepairStep[];
}

export interface RepairStep {
  conceptId: string;
  topicId?: string;
  title: string;
  reason: string;
  evidenceLine?: string;
  /** false when no reviewed lesson exists for the concept. */
  available: boolean;
}

/** Minimal evidence projection sent to the AI tutor. Never includes unrelated history. */
export interface TutorEvidenceProjection {
  goals: LearningGoal[];
  formatPreferences: FormatPreference[];
  topicId: string;
  concepts: Array<{
    conceptId: string;
    name: string;
    state: EvidenceState;
    correct: number;
    incorrect: number;
  }>;
}
