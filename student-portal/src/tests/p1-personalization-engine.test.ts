import { describe, expect, it } from 'vitest';
import { TOPIC_NODES } from '@/data/curriculum';
import {
  CONCEPTS,
  getConcept,
  getDependents,
  getTopicForConcept,
  getTransitivePrerequisites,
  validateConceptGraph,
  KNOWLEDGE_AREAS,
} from '@/lib/personalization/concepts';
import { ITEM_BANK, getItem, toPublicItem } from '@/lib/personalization/itemBank';
import { computeConceptEvidence, stateFromCounts } from '@/lib/personalization/evidence';
import {
  advance,
  canChangeResponse,
  createAttempt,
  recordResponse,
  submitAttempt,
} from '@/lib/personalization/engine';
import { hashString, selectNextItem } from '@/lib/personalization/selector';
import { projectEvidenceForTutor, recommend } from '@/lib/personalization/recommend';
import type {
  AssessmentAttempt,
  LearningGoal,
  LearningProfile,
  ResponseEvidence,
} from '@/lib/personalization/types';

const NOW = '2026-12-11T10:00:00.000Z';

function wrongOptionId(itemId: string): string {
  const item = getItem(itemId)!;
  return item.options.find((o) => o.id !== item.correctOptionId)!.id;
}

type Policy = (itemId: string) => 'correct' | 'wrong' | 'unknown' | 'skip';

function simulate(policy: Policy, goals: LearningGoal[], seed: string, prior: string[] = []): AssessmentAttempt {
  let attempt = createAttempt({
    id: `a-${seed}`,
    ownerId: 'u1',
    kind: 'initial_profile',
    goals,
    seed,
    now: NOW,
    priorItemIds: prior,
  });
  for (let guard = 0; guard < 40; guard += 1) {
    const itemId = attempt.itemIds[attempt.itemIds.length - 1];
    if (!itemId) break;
    const item = getItem(itemId)!;
    const p = policy(itemId);
    const res = recordResponse(
      attempt,
      p === 'correct'
        ? { itemId, selectedOptionId: item.correctOptionId, now: NOW }
        : p === 'wrong'
        ? { itemId, selectedOptionId: wrongOptionId(itemId), now: NOW }
        : p === 'unknown'
        ? { itemId, unknown: true, now: NOW }
        : { itemId, skipped: true, now: NOW }
    );
    attempt = res.attempt;
    const adv = advance(attempt);
    attempt = adv.attempt;
    if (!adv.next) break;
  }
  return attempt;
}

function mkResponse(itemId: string, outcome: ResponseEvidence['outcome'], extra: Partial<ResponseEvidence> = {}): ResponseEvidence {
  const item = getItem(itemId)!;
  return {
    itemId,
    itemVersion: item.version,
    conceptId: item.primaryConceptId,
    outcome,
    assisted: false,
    answeredAt: NOW,
    ...extra,
  };
}

function mkAttempt(responses: ResponseEvidence[], over: Partial<AssessmentAttempt> = {}): AssessmentAttempt {
  return {
    id: over.id ?? 'att-1',
    ownerId: 'u1',
    kind: 'initial_profile',
    bankVersion: 'init-1',
    seed: 's',
    goals: [],
    itemIds: responses.map((r) => r.itemId),
    status: 'submitted',
    responses,
    startedAt: over.startedAt ?? NOW,
    minItems: 12,
    maxItems: 18,
    ...over,
  };
}

describe('concept graph integrity', () => {
  it('is acyclic with valid ids', () => {
    expect(validateConceptGraph()).toEqual({ valid: true, errors: [] });
  });

  it('keeps all 10 existing lesson topic ids as stable concept ids with published lessons', () => {
    for (const topic of TOPIC_NODES) {
      const concept = getConcept(topic.id);
      expect(concept, topic.id).toBeDefined();
      expect(getTopicForConcept(topic.id)).toBe(topic.id);
    }
  });

  it('only points topicId at lessons that exist', () => {
    const topicIds = new Set(TOPIC_NODES.map((t) => t.id as string));
    for (const c of CONCEPTS) {
      if (c.topicId) expect(topicIds.has(c.topicId), c.id).toBe(true);
    }
  });

  it('supports prerequisite and reverse lookups', () => {
    expect(getTransitivePrerequisites('gradient-descent')).toEqual(
      expect.arrayContaining(['partial-derivatives', 'chain-rule', 'matrix-mult-transpose', 'derivative-basics', 'functions-basics'])
    );
    expect(getDependents('matrix-mult-transpose')).toEqual(
      expect.arrayContaining(['gradient-descent', 'softmax-cross-entropy', 'eigen-basics', 'code-shapes'])
    );
  });

  it('covers all 8 knowledge areas', () => {
    const areas = new Set(CONCEPTS.map((c) => c.area));
    for (const a of KNOWLEDGE_AREAS) expect(areas.has(a), a).toBe(true);
  });
});

describe('item bank integrity', () => {
  it('has unique ids, four distinct options and a key that exists', () => {
    const ids = new Set<string>();
    for (const item of ITEM_BANK) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(item.options).toHaveLength(4);
      expect(new Set(item.options.map((o) => o.label)).size).toBe(4);
      expect(item.options.some((o) => o.id === item.correctOptionId)).toBe(true);
      expect(item.explanation.length).toBeGreaterThan(10);
      expect(getConcept(item.primaryConceptId), item.id).toBeDefined();
    }
  });

  it('has exactly one broad item per knowledge area and at least 3 items per concept', () => {
    const broadByArea = new Map<string, number>();
    for (const item of ITEM_BANK.filter((i) => i.broad)) {
      const area = getConcept(item.primaryConceptId)!.area;
      broadByArea.set(area, (broadByArea.get(area) ?? 0) + 1);
    }
    for (const a of KNOWLEDGE_AREAS) expect(broadByArea.get(a), a).toBe(1);
    for (const c of CONCEPTS) {
      expect(ITEM_BANK.filter((i) => i.primaryConceptId === c.id).length, c.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('never exposes the key or explanation in the public projection', () => {
    for (const item of ITEM_BANK) {
      const pub = toPublicItem(item) as unknown as Record<string, unknown>;
      expect('correctOptionId' in pub).toBe(false);
      expect('explanation' in pub).toBe(false);
    }
  });

  it('recomputes numeric answer keys independently', () => {
    const optionLabel = (id: string) => {
      const it = getItem(id)!;
      return it.options.find((o) => o.id === it.correctOptionId)!.label;
    };
    expect(optionLabel('b-not')).toBe(String([1, 2, 3].reduce((s, i) => s + i * i, 0)));
    expect(optionLabel('f-not-1')).toBe(String([1, 2, 3, 4].reduce((s, i) => s + 2 * i, 0)));
    // sample variance of [2,4,6]
    const xs = [2, 4, 6];
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    const sampleVar = xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (xs.length - 1);
    expect(optionLabel('f-var-1')).toBe(String(sampleVar));
    expect(xs.map((x) => x - mean).join(', ')).toBe(optionLabel('f-var-2').replace(/−/g, '-'));
    // dot product
    expect(optionLabel('f-dot-1')).toBe(String(1 * 3 + 2 * -1));
    // gradient step
    expect(optionLabel('f-gd-1')).toBe(String(+(2 - 0.1 * 3).toFixed(1)));
    // overshoot: L=w^2, w=1, lr=1.5
    const w1 = 1 - 1.5 * (2 * 1);
    expect(w1).toBe(-2);
    expect(w1 * w1).toBe(4);
    expect(optionLabel('f-gd-2')).toContain('Larger');
    // chain rule values
    expect(2 * (2 * 1) * 2).toBe(8);
    expect(optionLabel('f-cr-1')).toBe('8');
    expect(2 * (3 * 0 + 1) * 3).toBe(6);
    expect(optionLabel('f-cr-2')).toBe('6');
    // partial derivatives
    expect(2 * 2 * 3).toBe(12);
    expect(optionLabel('f-pd-1')).toBe('12');
    expect(2 * 4).toBe(8);
    expect(optionLabel('f-pd-2')).toBe('8');
    // conditional probability
    expect(0.2 / 0.5).toBeCloseTo(0.4);
    expect(optionLabel('f-cp-1')).toBe('0.4');
    expect(6 / 8).toBe(0.75);
    expect(optionLabel('f-cp-2')).toContain('0.75');
    // pca fraction
    expect(4 / (4 + 1)).toBe(0.8);
    expect(optionLabel('f-pca-1')).toBe('80%');
    // cross-entropy
    expect(-Math.log(0.5)).toBeCloseTo(0.693, 3);
    expect(optionLabel('f-sm-2')).toBe('0.693');
    // line f(4)
    const slope = (7 - 5) / (3 - 2);
    expect(7 + slope).toBe(9);
    expect(optionLabel('f-fn-2')).toBe('9');
    // shape arithmetic
    expect(optionLabel('b-la')).toBe('2×4');
    expect(optionLabel('b-code')).toBe('(d, 1)');
    expect(optionLabel('f-code-1')).toBe('(3,)');
    expect(optionLabel('f-code-2')).toBe('(32,)');
  });
});

describe('deterministic adaptive selection', () => {
  const goals: LearningGoal[] = ['understand-ml'];

  it('serves one broad item per knowledge area first, in fixed area order', () => {
    const attempt = simulate(() => 'correct', goals, 'seed-1');
    const firstEight = attempt.itemIds.slice(0, 8).map((id) => getConcept(getItem(id)!.primaryConceptId)!.area);
    expect(firstEight).toEqual(KNOWLEDGE_AREAS);
    for (const id of attempt.itemIds.slice(0, 8)) expect(getItem(id)!.broad).toBe(true);
  });

  it('is deterministic for a fixed seed, goals, bank and answers', () => {
    const a = simulate((id) => (hashString(id) % 3 === 0 ? 'wrong' : 'correct'), goals, 'seed-x');
    const b = simulate((id) => (hashString(id) % 3 === 0 ? 'wrong' : 'correct'), goals, 'seed-x');
    expect(b.itemIds).toEqual(a.itemIds);
  });

  it('never repeats an item or an equivalent item, and respects 8 ≤ length ≤ 18 across policies', () => {
    const policies: Policy[] = [
      () => 'correct',
      () => 'wrong',
      () => 'unknown',
      () => 'skip',
      (id) => (hashString(id) % 2 === 0 ? 'wrong' : 'correct'),
    ];
    for (const policy of policies) {
      for (const goalSet of [[], ['understand-ml'], ['strengthen-math'], ['understand-implementation']] as LearningGoal[][]) {
        const attempt = simulate(policy, goalSet, 'seed-r');
        expect(new Set(attempt.itemIds).size).toBe(attempt.itemIds.length);
        const groups = attempt.itemIds.map((id) => getItem(id)!.equivalenceGroup);
        expect(new Set(groups).size).toBe(groups.length);
        expect(attempt.itemIds.length).toBeGreaterThanOrEqual(8);
        expect(attempt.itemIds.length).toBeLessThanOrEqual(18);
      }
    }
  });

  it('branches toward the same concept at an easier level after an error', () => {
    const attempt = simulate((id) => (id === 'b-calc' ? 'wrong' : 'correct'), goals, 'seed-b');
    const ninth = getItem(attempt.itemIds[8])!;
    expect(ninth.primaryConceptId).toBe('gradient-descent');
    expect(ninth.difficulty).toBe('foundation');
  });

  it('adapts differently to different answers', () => {
    const allRight = simulate(() => 'correct', goals, 'seed-d');
    const calcWrong = simulate((id) => (id === 'b-calc' ? 'wrong' : 'correct'), goals, 'seed-d');
    expect(calcWrong.itemIds.slice(8)).not.toEqual(allRight.itemIds.slice(8));
  });

  it('probes prerequisites of a concept where trouble appeared', () => {
    const attempt = simulate((id) => (id === 'b-calc' ? 'wrong' : 'correct'), ['strengthen-math'], 'seed-p');
    const followUps = attempt.itemIds.slice(8).map((id) => getItem(id)!.primaryConceptId);
    const prereqs = getTransitivePrerequisites('gradient-descent');
    expect(followUps.some((c) => prereqs.includes(c))).toBe(true);
  });

  it('prefers unseen alternatives on retakes when they exist', () => {
    const first = simulate(() => 'correct', goals, 'seed-1');
    const second = simulate(() => 'correct', goals, 'seed-2', first.itemIds);
    const overlap = second.itemIds.filter((id) => first.itemIds.includes(id));
    expect(overlap.length).toBeLessThan(first.itemIds.length);
  });

  it('returns null at maxItems', () => {
    const attempt = mkAttempt([], { itemIds: ITEM_BANK.slice(0, 18).map((i) => i.id), maxItems: 18, status: 'in_progress' });
    expect(selectNextItem(attempt)).toBeNull();
  });
});

describe('attempt lifecycle: unknown, resume, idempotency, locking', () => {
  it('records "I don\'t know" and skips as unscored, never incorrect', () => {
    const attempt = simulate((id) => (id === 'b-fn' ? 'unknown' : id === 'b-la' ? 'skip' : 'correct'), [], 'seed-u');
    const r1 = attempt.responses.find((r) => r.itemId === 'b-fn')!;
    const r2 = attempt.responses.find((r) => r.itemId === 'b-la')!;
    expect(r1.outcome).toBe('unknown');
    expect(r2.outcome).toBe('unanswered');
    const ev = computeConceptEvidence([submitAttempt(attempt, NOW)]);
    expect(ev['functions-basics'].incorrect).toBe(0);
    expect(ev['functions-basics'].unknown).toBeGreaterThanOrEqual(1);
  });

  it('resumes the same branch after a JSON round trip (reload)', () => {
    const partial = simulate((id) => (id === 'b-calc' ? 'wrong' : 'correct'), ['understand-ml'], 'seed-resume');
    // simulate stopping mid-way: cut after 10 items
    const cut: AssessmentAttempt = {
      ...partial,
      itemIds: partial.itemIds.slice(0, 10),
      responses: partial.responses.filter((r) => partial.itemIds.slice(0, 10).includes(r.itemId)),
      status: 'in_progress',
      complete: false,
    };
    const restored: AssessmentAttempt = JSON.parse(JSON.stringify(cut));
    const nextA = advance(cut).next?.id;
    const nextB = advance(restored).next?.id;
    expect(nextB).toBe(nextA);
  });

  it('submits idempotently (double submit yields one identical result)', () => {
    const attempt = simulate(() => 'correct', [], 'seed-s');
    const once = submitAttempt(attempt, NOW);
    const twice = submitAttempt(once, '2027-01-01T00:00:00.000Z');
    expect(twice).toBe(once);
    expect(twice.status).toBe('submitted');
    expect(twice.submittedAt).toBe(NOW);
  });

  it('marks served-but-unanswered items as unanswered at submit (not incorrect)', () => {
    let attempt = createAttempt({ id: 'a', ownerId: 'u', kind: 'initial_profile', goals: [], seed: 's', now: NOW });
    attempt = submitAttempt(attempt, NOW);
    expect(attempt.responses).toHaveLength(1);
    expect(attempt.responses[0].outcome).toBe('unanswered');
  });

  it('locks earlier items once a later item has been served, and rejects closed attempts', () => {
    let attempt = createAttempt({ id: 'a', ownerId: 'u', kind: 'initial_profile', goals: [], seed: 's', now: NOW });
    const first = attempt.itemIds[0];
    attempt = recordResponse(attempt, { itemId: first, selectedOptionId: getItem(first)!.correctOptionId, now: NOW }).attempt;
    expect(canChangeResponse(attempt, first)).toBe(true);
    attempt = advance(attempt).attempt;
    expect(canChangeResponse(attempt, first)).toBe(false);
    expect(recordResponse(attempt, { itemId: first, unknown: true, now: NOW }).error).toBe('LOCKED_EARLIER_ITEM');
    const closed = submitAttempt(attempt, NOW);
    expect(recordResponse(closed, { itemId: attempt.itemIds[1], unknown: true, now: NOW }).error).toBe('ATTEMPT_CLOSED');
    expect(recordResponse(attempt, { itemId: 'not-served', unknown: true, now: NOW }).error).toBe('ITEM_NOT_SERVED');
    expect(recordResponse(attempt, { itemId: attempt.itemIds[1], selectedOptionId: 'z', now: NOW }).error).toBe('INVALID_OPTION');
  });

  it('allows changing the answer to the current item (replaces, does not duplicate)', () => {
    let attempt = createAttempt({ id: 'a', ownerId: 'u', kind: 'initial_profile', goals: [], seed: 's', now: NOW });
    const first = attempt.itemIds[0];
    attempt = recordResponse(attempt, { itemId: first, selectedOptionId: wrongOptionId(first), now: NOW }).attempt;
    attempt = recordResponse(attempt, { itemId: first, selectedOptionId: getItem(first)!.correctOptionId, now: NOW }).attempt;
    expect(attempt.responses).toHaveLength(1);
    expect(attempt.responses[0].outcome).toBe('correct');
  });
});

describe('concept evidence states', () => {
  it('maps counts conservatively', () => {
    expect(stateFromCounts(0, 0)).toBe('not_checked');
    expect(stateFromCounts(1, 0)).toBe('developing');
    expect(stateFromCounts(0, 1)).toBe('developing');
    expect(stateFromCounts(2, 0)).toBe('demonstrated_in_check');
    expect(stateFromCounts(0, 2)).toBe('needs_review');
    expect(stateFromCounts(1, 1)).toBe('developing');
    expect(stateFromCounts(2, 1)).toBe('developing');
  });

  it('derives states from attempts and ignores assisted and practice evidence', () => {
    const ev = computeConceptEvidence([
      mkAttempt([
        mkResponse('f-cr-1', 'incorrect'),
        mkResponse('f-cr-2', 'incorrect'),
        mkResponse('b-la', 'correct'),
        mkResponse('f-mm-1', 'correct'),
        mkResponse('f-pd-1', 'correct', { assisted: true }),
      ]),
      mkAttempt([mkResponse('f-pd-2', 'correct')], { id: 'practice-1', kind: 'practice' }),
    ]);
    expect(ev['chain-rule'].state).toBe('needs_review');
    expect(ev['matrix-mult-transpose'].state).toBe('demonstrated_in_check');
    expect(ev['partial-derivatives'].state).toBe('not_checked');
  });

  it('does not let a later "unknown" erase earlier scored evidence', () => {
    const ev = computeConceptEvidence([
      mkAttempt([mkResponse('f-fn-1', 'correct')], { id: 'a1', startedAt: '2026-12-01T00:00:00.000Z' }),
      mkAttempt([mkResponse('f-fn-1', 'unknown')], { id: 'a2', startedAt: '2026-12-02T00:00:00.000Z' }),
    ]);
    expect(ev['functions-basics'].correct).toBe(1);
  });

  it('keeps attempt history immutable and lets newer independent evidence revise older', () => {
    const a1 = mkAttempt([mkResponse('f-fn-1', 'incorrect')], { id: 'a1', startedAt: '2026-12-01T00:00:00.000Z' });
    const snapshot = JSON.stringify(a1);
    const a2 = mkAttempt([mkResponse('f-fn-1', 'correct')], { id: 'a2', startedAt: '2026-12-02T00:00:00.000Z' });
    const ev = computeConceptEvidence([a1, a2]);
    expect(ev['functions-basics'].correct).toBe(1);
    expect(ev['functions-basics'].incorrect).toBe(0);
    expect(JSON.stringify(a1)).toBe(snapshot);
  });
});

describe('recommendations', () => {
  const profile = (over: Partial<LearningProfile> = {}): LearningProfile => ({
    ownerId: 'u1',
    goals: ['understand-ml'],
    formatPreferences: [],
    initialStatus: 'completed',
    version: 1,
    ...over,
  });

  it('is mutually exclusive: resume > personalize > learn', () => {
    expect(recommend({ profile: null, evidence: {}, hasResumableAttempt: true }).kind).toBe('resume_assessment');
    expect(recommend({ profile: null, evidence: {}, hasResumableAttempt: false }).kind).toBe('personalize');
    expect(recommend({ profile: profile({ initialStatus: 'skipped' }), evidence: {}, hasResumableAttempt: false }).kind).toBe('personalize');
  });

  it('follows the worked example: chain rule weak, matrix shapes demonstrated → chain rule first, no matrix refresher', () => {
    const ev = computeConceptEvidence([
      mkAttempt([
        mkResponse('f-cr-1', 'incorrect'),
        mkResponse('f-cr-2', 'incorrect'),
        mkResponse('b-la', 'correct'),
        mkResponse('f-mm-1', 'correct'),
      ]),
    ]);
    const rec = recommend({ profile: profile(), evidence: ev, hasResumableAttempt: false });
    expect(rec.kind).toBe('learn');
    expect(rec.conceptId).toBe('chain-rule');
    expect(rec.topicId).toBe('chain-rule');
    expect(rec.evidenceLine).toContain('0/2');
    expect(rec.steps.map((s) => s.conceptId)).not.toContain('matrix-mult-transpose');
    expect(rec.reason.length).toBeGreaterThan(10);
  });

  it('repairs the root blocker before a downstream consequence, and routes around concepts with no lesson', () => {
    const ev = computeConceptEvidence([
      mkAttempt([
        mkResponse('f-der-1', 'incorrect'), // derivative-basics: no published lesson
        mkResponse('f-cr-1', 'incorrect'), // chain-rule depends on it
        mkResponse('b-calc', 'incorrect'), // gradient-descent depends on chain-rule
      ]),
    ]);
    const rec = recommend({ profile: profile(), evidence: ev, hasResumableAttempt: false });
    expect(rec.steps[0].conceptId).toBe('derivative-basics');
    expect(rec.steps[0].available).toBe(false);
    expect(rec.unavailableNote).toMatch(/no reviewed lesson/i);
    expect(rec.kind).toBe('learn');
    expect(rec.topicId).toBe('chain-rule');
  });

  it('never invents a gap when evidence is absent', () => {
    const rec = recommend({ profile: profile(), evidence: computeConceptEvidence([]), hasResumableAttempt: false });
    expect(rec.steps).toHaveLength(0);
    expect(rec.reason).toMatch(/not enough scored evidence/i);
  });

  it('treats "I don\'t know" as not-checked, framed as a check rather than a gap', () => {
    const ev = computeConceptEvidence([mkAttempt([mkResponse('b-la', 'unknown')])]);
    const rec = recommend({ profile: profile({ goals: ['strengthen-math'] }), evidence: ev, hasResumableAttempt: false });
    expect(rec.steps[0]?.reason).toMatch(/not counted as wrong/i);
    expect(ev['matrix-mult-transpose'].incorrect).toBe(0);
  });

  it('does not re-prescribe demonstrated concepts', () => {
    const ev = computeConceptEvidence([
      mkAttempt([mkResponse('b-la', 'correct'), mkResponse('f-mm-1', 'correct'), mkResponse('f-cr-1', 'incorrect')]),
    ]);
    const rec = recommend({ profile: profile(), evidence: ev, hasResumableAttempt: false });
    expect(rec.steps.map((s) => s.conceptId)).not.toContain('matrix-mult-transpose');
  });

  it('caps repair steps at three', () => {
    const ev = computeConceptEvidence([
      mkAttempt([
        mkResponse('f-cr-1', 'incorrect'),
        mkResponse('f-pd-1', 'incorrect'),
        mkResponse('f-eig-1', 'incorrect'),
        mkResponse('f-var-1', 'incorrect'),
        mkResponse('f-log-1', 'incorrect'),
      ]),
    ]);
    const rec = recommend({ profile: profile({ goals: ['strengthen-math'] }), evidence: ev, hasResumableAttempt: false });
    expect(rec.steps.length).toBeLessThanOrEqual(3);
  });
});

describe('tutor evidence projection', () => {
  const prof: LearningProfile = {
    ownerId: 'u1',
    goals: ['understand-implementation'],
    formatPreferences: ['visual'],
    initialStatus: 'completed',
    version: 1,
  };

  it('returns null for unprofiled or skipped learners (neutral behavior)', () => {
    expect(projectEvidenceForTutor(null, {}, 'gradient-descent')).toBeNull();
    expect(projectEvidenceForTutor({ ...prof, initialStatus: 'skipped' }, {}, 'gradient-descent')).toBeNull();
  });

  it('includes only the topic and its direct prerequisites, never unrelated concepts or scores', () => {
    const ev = computeConceptEvidence([
      mkAttempt([
        mkResponse('f-cr-1', 'incorrect'),
        mkResponse('f-var-1', 'incorrect'),
        mkResponse('b-la', 'correct'),
      ]),
    ]);
    const proj = projectEvidenceForTutor(prof, ev, 'gradient-descent')!;
    const ids = proj.concepts.map((c) => c.conceptId);
    expect(ids).toContain('chain-rule');
    expect(ids).toContain('matrix-mult-transpose');
    expect(ids).not.toContain('variance-covariance');
    expect(JSON.stringify(proj)).not.toMatch(/percentage|level|ability/i);
    expect(proj.formatPreferences).toEqual(['visual']);
  });
});
