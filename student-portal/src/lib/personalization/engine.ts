import { BANK_VERSION, ITEM_BANK, getItem, isCorrectOption } from './itemBank';
import { DEFAULT_MAX_ITEMS, DEFAULT_MIN_ITEMS, selectNextItem } from './selector';
import type {
  AssessmentAttempt,
  AssessmentKind,
  Confidence,
  LearningGoal,
  QuestionItem,
  ResponseEvidence,
} from './types';

export interface CreateAttemptInput {
  id: string;
  ownerId: string;
  kind: AssessmentKind;
  goals: LearningGoal[];
  seed: string;
  now: string;
  topicId?: string;
  timerSeconds?: number | null;
  priorItemIds?: string[];
  maxItems?: number;
  minItems?: number;
}

export interface EngineResult {
  attempt: AssessmentAttempt;
  error?: 'ATTEMPT_CLOSED' | 'ITEM_NOT_SERVED' | 'LOCKED_EARLIER_ITEM' | 'INVALID_OPTION';
}

/** Create an attempt with a fixed bank version and serve the first item. */
export function createAttempt(input: CreateAttemptInput, bank: QuestionItem[] = ITEM_BANK): AssessmentAttempt {
  const base: AssessmentAttempt = {
    id: input.id,
    ownerId: input.ownerId,
    kind: input.kind,
    topicId: input.topicId,
    bankVersion: BANK_VERSION,
    seed: input.seed,
    goals: [...input.goals],
    itemIds: [],
    status: 'in_progress',
    responses: [],
    startedAt: input.now,
    timerSeconds: input.timerSeconds ?? null,
    minItems: input.minItems ?? DEFAULT_MIN_ITEMS,
    maxItems: input.maxItems ?? DEFAULT_MAX_ITEMS,
    priorItemIds: input.priorItemIds ?? [],
  };
  const first = selectNextItem(base, bank);
  return first ? { ...base, itemIds: [first.id] } : { ...base, complete: true };
}

export interface ResponseInput {
  itemId: string;
  /** Option picked. Omit together with `unknown`/`skipped` for no selection. */
  selectedOptionId?: string;
  /** "I don't know": unscored, distinct from incorrect. */
  unknown?: boolean;
  /** Skipped without answering: unscored. */
  skipped?: boolean;
  confidence?: Confidence;
  assisted?: boolean;
  timeMs?: number;
  now: string;
}

/**
 * Record (or replace) the response for a served item. Idempotent for the same payload.
 * Earlier items become locked once a later item has been served, so the adaptive branch stays consistent.
 */
export function recordResponse(attempt: AssessmentAttempt, input: ResponseInput): EngineResult {
  if (attempt.status !== 'in_progress') return { attempt, error: 'ATTEMPT_CLOSED' };
  const item = getItem(input.itemId);
  if (!item || !attempt.itemIds.includes(input.itemId)) return { attempt, error: 'ITEM_NOT_SERVED' };
  const lastId = attempt.itemIds[attempt.itemIds.length - 1];
  if (input.itemId !== lastId) return { attempt, error: 'LOCKED_EARLIER_ITEM' };

  let outcome: ResponseEvidence['outcome'];
  if (input.unknown) {
    outcome = 'unknown';
  } else if (input.skipped || !input.selectedOptionId) {
    outcome = 'unanswered';
  } else {
    if (!item.options.some((o) => o.id === input.selectedOptionId)) {
      return { attempt, error: 'INVALID_OPTION' };
    }
    outcome = isCorrectOption(item, input.selectedOptionId) ? 'correct' : 'incorrect';
  }

  const response: ResponseEvidence = {
    itemId: item.id,
    itemVersion: item.version,
    conceptId: item.primaryConceptId,
    selectedOptionId: outcome === 'correct' || outcome === 'incorrect' ? input.selectedOptionId : undefined,
    outcome,
    confidence: input.confidence,
    assisted: input.assisted === true,
    answeredAt: input.now,
    timeMs: input.timeMs,
  };
  const others = attempt.responses.filter((r) => r.itemId !== item.id);
  return { attempt: { ...attempt, responses: [...others, response] } };
}

export function hasResponse(attempt: AssessmentAttempt, itemId: string): boolean {
  return attempt.responses.some((r) => r.itemId === itemId);
}

/** Serve the next item if the current one has a response. Returns null `next` when the selector is exhausted. */
export function advance(
  attempt: AssessmentAttempt,
  bank: QuestionItem[] = ITEM_BANK
): { attempt: AssessmentAttempt; next: QuestionItem | null } {
  if (attempt.status !== 'in_progress') return { attempt, next: null };
  const lastId = attempt.itemIds[attempt.itemIds.length - 1];
  if (lastId && !hasResponse(attempt, lastId)) return { attempt, next: null };
  const next = selectNextItem(attempt, bank);
  if (!next) return { attempt: { ...attempt, complete: true }, next: null };
  return { attempt: { ...attempt, itemIds: [...attempt.itemIds, next.id] }, next };
}

/**
 * Final submit. Idempotent: a second call returns the identical submitted attempt.
 * Served-but-unanswered items become `unanswered` (unscored, never incorrect).
 */
export function submitAttempt(attempt: AssessmentAttempt, now: string): AssessmentAttempt {
  if (attempt.status === 'submitted') return attempt;
  const answered = new Set(attempt.responses.map((r) => r.itemId));
  const filler: ResponseEvidence[] = attempt.itemIds
    .filter((id) => !answered.has(id))
    .map((id) => {
      const item = getItem(id);
      return {
        itemId: id,
        itemVersion: item?.version ?? attempt.bankVersion,
        conceptId: item?.primaryConceptId ?? 'unknown',
        outcome: 'unanswered' as const,
        assisted: false,
        answeredAt: now,
      };
    });
  return {
    ...attempt,
    status: 'submitted',
    submittedAt: now,
    responses: [...attempt.responses, ...filler],
  };
}

export function abandonAttempt(attempt: AssessmentAttempt, now: string): AssessmentAttempt {
  if (attempt.status !== 'in_progress') return attempt;
  return { ...attempt, status: 'abandoned', submittedAt: now };
}

export function getCurrentItemId(attempt: AssessmentAttempt): string | undefined {
  return attempt.itemIds[attempt.itemIds.length - 1];
}

export function canChangeResponse(attempt: AssessmentAttempt, itemId: string): boolean {
  return attempt.status === 'in_progress' && attempt.itemIds[attempt.itemIds.length - 1] === itemId;
}

export function countAnswered(attempt: AssessmentAttempt): number {
  return attempt.responses.filter((r) => r.outcome === 'correct' || r.outcome === 'incorrect').length;
}
