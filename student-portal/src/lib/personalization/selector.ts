import { CONCEPTS, KNOWLEDGE_AREAS, getConcept } from './concepts';
import { ITEM_BANK } from './itemBank';
import type {
  AssessmentAttempt,
  ItemDifficulty,
  KnowledgeArea,
  LearningGoal,
  QuestionItem,
  ResponseEvidence,
} from './types';

export const DEFAULT_MIN_ITEMS = 12;
export const DEFAULT_MAX_ITEMS = 18;
/** Below this priority, a follow-up is not considered useful enough to extend the assessment past minItems. */
const USEFUL_FOLLOW_UP_THRESHOLD = 25;

const DIFFICULTY_RANK: Record<ItemDifficulty, number> = { foundation: 0, intermediate: 1, advanced: 2 };

const GOAL_AREAS: Record<LearningGoal, KnowledgeArea[]> = {
  'understand-ml': ['ml-foundations', 'calculus-optimization'],
  'strengthen-math': ['algebra-functions', 'linear-algebra', 'calculus-optimization', 'probability', 'statistics'],
  'understand-implementation': ['math-to-code', 'notation', 'linear-algebra'],
};

/** FNV-1a 32-bit. Deterministic tiebreaker only; never affects correctness. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function goalRelevant(conceptId: string, goals: LearningGoal[]): boolean {
  const concept = getConcept(conceptId);
  if (!concept || goals.length === 0) return false;
  return goals.some((g) => GOAL_AREAS[g].includes(concept.area));
}

function eligibleItems(attempt: AssessmentAttempt, bank: QuestionItem[]): QuestionItem[] {
  const served = new Set(attempt.itemIds);
  const servedGroups = new Set(
    attempt.itemIds.map((id) => bank.find((b) => b.id === id)?.equivalenceGroup ?? id)
  );
  return bank.filter(
    (i) =>
      i.allowedKinds.includes(attempt.kind) &&
      !served.has(i.id) &&
      !servedGroups.has(i.equivalenceGroup ?? i.id)
  );
}

function pickByPreference(
  attempt: AssessmentAttempt,
  items: QuestionItem[],
  tiebreakKey: string
): QuestionItem | undefined {
  if (items.length === 0) return undefined;
  const prior = new Set(attempt.priorItemIds ?? []);
  return [...items].sort((a, b) => {
    // Prefer items not seen in earlier attempts, then broad, then stable seeded order.
    const ap = prior.has(a.id) ? 1 : 0;
    const bp = prior.has(b.id) ? 1 : 0;
    if (ap !== bp) return ap - bp;
    const ab = a.broad ? 0 : 1;
    const bb = b.broad ? 0 : 1;
    if (ab !== bb) return ab - bb;
    const ha = hashString(`${attempt.seed}|${tiebreakKey}|${a.id}`);
    const hb = hashString(`${attempt.seed}|${tiebreakKey}|${b.id}`);
    return ha - hb || a.id.localeCompare(b.id);
  })[0];
}

interface FollowUpCandidate {
  conceptId: string;
  score: number;
  item: QuestionItem;
}

/**
 * Deterministic adaptive selection.
 *
 * Phase 1: one broad screening item per knowledge area (in fixed area order).
 * Phase 2: follow-ups ranked by (suspected gap > uncertainty > prerequisite probe > goal relevance >
 *          second observation > deeper probe). Equivalent items (same group) are never served twice.
 * Stops at `maxItems`, when no eligible item exists, or after `minItems` when no follow-up is useful.
 *
 * Pure function of (attempt, bank): the same seed, answers, goals and bank always yield the same next item.
 */
export function selectNextItem(
  attempt: AssessmentAttempt,
  bank: QuestionItem[] = ITEM_BANK
): QuestionItem | null {
  if (attempt.itemIds.length >= attempt.maxItems) return null;
  const eligible = eligibleItems(attempt, bank);
  if (eligible.length === 0) return null;

  // Phase 1 — broad screening, one per area, fixed order.
  const servedBroadAreas = new Set<KnowledgeArea>();
  for (const id of attempt.itemIds) {
    const it = bank.find((b) => b.id === id);
    if (it?.broad) {
      const area = getConcept(it.primaryConceptId)?.area;
      if (area) servedBroadAreas.add(area);
    }
  }
  for (const area of KNOWLEDGE_AREAS) {
    if (servedBroadAreas.has(area)) continue;
    // Broad items first; foundation items of the same area are alternates (used on retakes when the
    // broad item was already seen). pickByPreference ranks: unseen before seen, broad before alternate.
    const inArea = eligible.filter(
      (i) =>
        getConcept(i.primaryConceptId)?.area === area && (i.broad || i.difficulty === 'foundation')
    );
    const pick = pickByPreference(attempt, inArea, `broad:${area}`);
    if (pick) return pick;
  }

  // Phase 2 — targeted follow-ups.
  const perConcept = new Map<string, ResponseEvidence[]>();
  for (const r of attempt.responses) {
    const list = perConcept.get(r.conceptId) ?? [];
    list.push(r);
    perConcept.set(r.conceptId, list);
  }

  const candidates: FollowUpCandidate[] = [];
  for (const concept of CONCEPTS) {
    const items = eligible.filter((i) => i.primaryConceptId === concept.id);
    if (items.length === 0) continue;

    const obs = perConcept.get(concept.id) ?? [];
    const scored = obs.filter((o) => (o.outcome === 'correct' || o.outcome === 'incorrect') && !o.assisted);
    const correct = scored.filter((o) => o.outcome === 'correct').length;
    const incorrect = scored.filter((o) => o.outcome === 'incorrect').length;
    const unknown = obs.filter((o) => o.outcome === 'unknown' || o.outcome === 'unanswered').length;
    const last = obs[obs.length - 1];

    let score = 0;
    if (incorrect > 0) score += 100;
    if (unknown > 0 && scored.length === 0) score += 80;
    if (last?.outcome === 'correct' && last.confidence === 'unsure') score += 60;
    if (correct > 0 && incorrect > 0) score += 40; // mixed evidence needs a tie-break observation

    // Prerequisite probing: if a concept that depends on this one showed trouble, probe this one.
    for (const dependent of CONCEPTS.filter((c) => c.prerequisites.includes(concept.id))) {
      const depObs = perConcept.get(dependent.id) ?? [];
      if (depObs.some((o) => o.outcome === 'incorrect' || o.outcome === 'unknown')) score += 70;
    }

    const relevant = goalRelevant(concept.id, attempt.goals);
    if (relevant) score += 20;
    // Favor two distinct observations for a goal-relevant concept that has exactly one so far.
    if (relevant && scored.length === 1 && incorrect === 0) score += 25;
    // Probe deeper only after a confident correct answer, and only where a harder item exists.
    if (last?.outcome === 'correct' && last.confidence === 'very_sure' && scored.length === 1) score += 10;

    // Settled concepts (two agreeing observations) are not probed again.
    if (scored.length >= 2 && (incorrect === 0 || correct === 0) && unknown === 0) score = 0;

    if (score <= 0) continue;

    // Choose the item within the concept.
    //  - after an error / "I don't know": the easiest unseen item (probe the same concept at an easier level)
    //  - after a correct answer: a distinct item at the same level or harder (a different application)
    //  - after a confident correct answer: prefer one level harder when such an item exists
    const wasWrong = last?.outcome === 'incorrect' || last?.outcome === 'unknown';
    let pool: QuestionItem[];
    if (wasWrong || !last) {
      const lowest = Math.min(...items.map((i) => DIFFICULTY_RANK[i.difficulty]));
      pool = items.filter((i) => DIFFICULTY_RANK[i.difficulty] === lowest);
    } else {
      const lastRank = DIFFICULTY_RANK[bank.find((b) => b.id === last.itemId)?.difficulty ?? 'foundation'];
      const wantRank = last.confidence === 'very_sure' ? lastRank + 1 : lastRank;
      const atOrAbove = items.filter((i) => DIFFICULTY_RANK[i.difficulty] >= wantRank);
      const base = atOrAbove.length > 0 ? atOrAbove : items;
      const lowest = Math.min(...base.map((i) => DIFFICULTY_RANK[i.difficulty]));
      pool = base.filter((i) => DIFFICULTY_RANK[i.difficulty] === lowest);
    }
    const item = pickByPreference(attempt, pool, `fu:${concept.id}`);
    if (item) candidates.push({ conceptId: concept.id, score, item });
  }

  if (candidates.length === 0) return null;
  candidates.sort(
    (a, b) =>
      b.score - a.score ||
      hashString(`${attempt.seed}|${a.conceptId}`) - hashString(`${attempt.seed}|${b.conceptId}`) ||
      a.conceptId.localeCompare(b.conceptId)
  );
  const best = candidates[0];
  if (attempt.itemIds.length >= attempt.minItems && best.score < USEFUL_FOLLOW_UP_THRESHOLD) {
    return null;
  }
  return best.item;
}
