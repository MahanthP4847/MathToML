import { CONCEPTS } from './concepts';
import { getItem } from './itemBank';
import type {
  AssessmentAttempt,
  ConceptEvidenceSummary,
  EvidenceState,
  ResponseEvidence,
} from './types';

/** Attempt kinds that may produce independent evidence. `practice` is supported practice and never counts. */
const INDEPENDENT_KINDS = new Set(['initial_profile', 'topic_diagnostic', 'independent_check']);

interface Observation {
  groupKey: string;
  outcome: ResponseEvidence['outcome'];
  kind: AssessmentAttempt['kind'];
  at: string;
  order: number;
  attemptId: string;
  attemptStartedAt: string;
}

/**
 * Collect the latest independent observation per distinct item group.
 * - Assisted responses and `practice` attempts never count.
 * - A newer independent observation of the same item group revises the older one (history is kept elsewhere).
 * - A newer `independent_check` on a concept where the learner scored >=2 correct and 0 incorrect
 *   supersedes earlier pre-study (`initial_profile` / `topic_diagnostic`) observations for that concept.
 * - `unknown` / `unanswered` are kept as observations but are never scored as incorrect.
 */
function latestObservations(attempts: AssessmentAttempt[]): Map<string, Map<string, Observation>> {
  const byConcept = new Map<string, Map<string, Observation>>();
  const latestPassedCheckAt = new Map<string, string>();
  let order = 0;
  const sorted = [...attempts].sort((a, b) => a.startedAt.localeCompare(b.startedAt));

  for (const attempt of sorted) {
    if (!INDEPENDENT_KINDS.has(attempt.kind)) continue;
    if (attempt.kind === 'independent_check') {
      const byConceptCounts = new Map<string, { correct: number; incorrect: number }>();
      for (const r of attempt.responses) {
        if (r.assisted) continue;
        if (r.outcome !== 'correct' && r.outcome !== 'incorrect') continue;
        const c = byConceptCounts.get(r.conceptId) ?? { correct: 0, incorrect: 0 };
        if (r.outcome === 'correct') c.correct += 1;
        else c.incorrect += 1;
        byConceptCounts.set(r.conceptId, c);
      }
      for (const [conceptId, c] of byConceptCounts.entries()) {
        if (c.correct >= 2 && c.incorrect === 0) {
          latestPassedCheckAt.set(conceptId, attempt.startedAt);
        }
      }
    }

    for (const r of attempt.responses) {
      order += 1;
      if (r.assisted) continue;
      const item = getItem(r.itemId);
      const groupKey = item?.equivalenceGroup ?? r.itemId;
      const concept = byConcept.get(r.conceptId) ?? new Map<string, Observation>();
      const prev = concept.get(groupKey);
      // A later "unknown" must not erase an earlier scored result; only newer scored evidence revises.
      const isScored = r.outcome === 'correct' || r.outcome === 'incorrect';
      if (prev && (prev.outcome === 'correct' || prev.outcome === 'incorrect') && !isScored) {
        continue;
      }
      concept.set(groupKey, {
        groupKey,
        outcome: r.outcome,
        kind: attempt.kind,
        at: r.answeredAt,
        order,
        attemptId: attempt.id,
        attemptStartedAt: attempt.startedAt,
      });
      byConcept.set(r.conceptId, concept);
    }
  }

  for (const [conceptId, passedAt] of latestPassedCheckAt.entries()) {
    const map = byConcept.get(conceptId);
    if (!map) continue;
    for (const [groupKey, obs] of Array.from(map.entries())) {
      if (
        (obs.kind === 'initial_profile' || obs.kind === 'topic_diagnostic') &&
        obs.attemptStartedAt <= passedAt
      ) {
        map.delete(groupKey);
      }
    }
  }

  return byConcept;
}

/** Conservative rule-based state from counts. Never produces a global ability label. */
export function stateFromCounts(correct: number, incorrect: number): EvidenceState {
  const scored = correct + incorrect;
  if (scored === 0) return 'not_checked';
  if (correct >= 2 && incorrect === 0) return 'demonstrated_in_check';
  if (incorrect >= 2 && correct === 0) return 'needs_review';
  return 'developing';
}

export function computeConceptEvidence(
  attempts: AssessmentAttempt[]
): Record<string, ConceptEvidenceSummary> {
  const observed = latestObservations(attempts);
  const out: Record<string, ConceptEvidenceSummary> = {};
  for (const concept of CONCEPTS) {
    const obs = Array.from(observed.get(concept.id)?.values() ?? []);
    const correct = obs.filter((o) => o.outcome === 'correct').length;
    const incorrect = obs.filter((o) => o.outcome === 'incorrect').length;
    const unknown = obs.filter((o) => o.outcome === 'unknown' || o.outcome === 'unanswered').length;
    const attemptIds = Array.from(new Set(obs.map((o) => o.attemptId)));
    const updatedAt = obs.map((o) => o.at).sort().pop();
    out[concept.id] = {
      conceptId: concept.id,
      state: stateFromCounts(correct, incorrect),
      correct,
      incorrect,
      unknown,
      scored: correct + incorrect,
      attemptIds,
      updatedAt,
    };
  }
  return out;
}

export function describeEvidence(summary: ConceptEvidenceSummary): string {
  if (summary.scored === 0) {
    return summary.unknown > 0
      ? `Not checked (${summary.unknown} marked "I don't know" — not counted as wrong)`
      : 'Not checked';
  }
  const base = `${summary.correct}/${summary.scored} correct on independent questions`;
  return summary.scored === 1 ? `${base} (single observation, provisional)` : base;
}

export const STATE_LABELS: Record<EvidenceState, string> = {
  not_checked: 'Not checked',
  developing: 'Developing',
  needs_review: 'Needs review',
  demonstrated_in_check: 'Demonstrated in check',
};
