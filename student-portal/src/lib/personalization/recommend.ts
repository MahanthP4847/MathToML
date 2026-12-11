import {
  CONCEPTS,
  getConcept,
  getConceptName,
  getDependents,
  getTopicForConcept,
  getTransitivePrerequisites,
} from './concepts';
import { describeEvidence } from './evidence';
import type {
  ConceptEvidenceSummary,
  LearningGoal,
  LearningProfile,
  Recommendation,
  RepairStep,
  TutorEvidenceProjection,
} from './types';

const GOAL_TARGETS: Record<LearningGoal, string[] | 'all'> = {
  'understand-ml': ['gradient-descent', 'eigenvalues-pca', 'softmax-cross-entropy'],
  'strengthen-math': 'all',
  'understand-implementation': ['code-shapes', 'matrix-mult-transpose', 'gradient-descent', 'notation-reading'],
};

function isGoalRelevant(conceptId: string, goals: LearningGoal[]): boolean {
  if (goals.length === 0) return false;
  const lineage = new Set([conceptId, ...allDependents(conceptId)]);
  return goals.some((g) => {
    const targets = GOAL_TARGETS[g];
    if (targets === 'all') return true;
    return targets.some((t) => lineage.has(t));
  });
}

function allDependents(conceptId: string): string[] {
  const out = new Set<string>();
  const visit = (id: string) => {
    for (const d of getDependents(id)) {
      if (!out.has(d)) {
        out.add(d);
        visit(d);
      }
    }
  };
  visit(conceptId);
  return Array.from(out);
}

function depth(conceptId: string): number {
  return getTransitivePrerequisites(conceptId).length;
}

function evidenceLine(summary: ConceptEvidenceSummary): string {
  const name = getConceptName(summary.conceptId);
  if (summary.scored === 0) return `${name}: ${describeEvidence(summary)}`;
  return `${summary.correct}/${summary.scored} on independent ${name.toLowerCase()} questions`;
}

function isGap(s: ConceptEvidenceSummary | undefined): boolean {
  return Boolean(s && s.incorrect > 0 && s.state !== 'demonstrated_in_check');
}

function stepFor(summary: ConceptEvidenceSummary, goals: LearningGoal[], gapIds: Set<string>): RepairStep {
  const concept = getConcept(summary.conceptId);
  const topicId = getTopicForConcept(summary.conceptId);
  const downstream = allDependents(summary.conceptId).filter((d) => gapIds.has(d));
  const provisional = summary.scored === 1;
  const lead = provisional
    ? `One question suggested difficulty here (provisional).`
    : `${summary.incorrect} of ${summary.scored} independent questions were missed.`;
  const because =
    downstream.length > 0
      ? ` It also underlies ${downstream.map(getConceptName).join(', ')}, where trouble also showed up.`
      : goals.length > 0 && isGoalRelevant(summary.conceptId, goals)
      ? ' It is relevant to your chosen goal.'
      : '';
  return {
    conceptId: summary.conceptId,
    topicId,
    title: concept?.name ?? summary.conceptId,
    reason: `${lead}${because}`,
    evidenceLine: evidenceLine(summary),
    available: Boolean(topicId),
  };
}

export interface RecommendInput {
  profile: LearningProfile | null;
  evidence: Record<string, ConceptEvidenceSummary>;
  /** True when an in-progress initial attempt can be resumed. */
  hasResumableAttempt: boolean;
  lastTopicId?: string;
}

/**
 * Evidence-based recommendation. Mutually exclusive primary action:
 *   resume_assessment | personalize | learn | explore.
 *
 * Gap ranking: repair the *root* blocker first (a gap concept whose own prerequisites are not also gaps),
 * ordered by goal relevance, number of downstream gap concepts, strength of evidence, then shallow depth.
 * Demonstrated concepts are never re-prescribed. Concepts with no published lesson are surfaced honestly
 * and the first *available* step is recommended.
 */
export function recommend(input: RecommendInput): Recommendation {
  const { profile, evidence, hasResumableAttempt, lastTopicId } = input;

  if (hasResumableAttempt) {
    return {
      kind: 'resume_assessment',
      reason: 'You started a knowledge check. Pick up where you left off — your answers are saved.',
      steps: [],
    };
  }

  const status = profile?.initialStatus ?? 'not_started';
  if (!profile || status === 'not_started' || status === 'skipped' || status === 'in_progress') {
    return {
      kind: 'personalize',
      reason:
        'No knowledge profile yet. A short check lets this app recommend what to learn first — or you can explore any topic without it.',
      steps: [],
    };
  }

  const goals = profile.goals;
  const summaries = CONCEPTS.map((c) => evidence[c.id]).filter(Boolean) as ConceptEvidenceSummary[];
  const gapSet = new Set(summaries.filter(isGap).map((s) => s.conceptId));

  // Root blockers among gaps.
  const roots = Array.from(gapSet).filter((id) => {
    const prereqs = getTransitivePrerequisites(id);
    return !prereqs.some((p) => gapSet.has(p));
  });

  const ranked = roots
    .map((id) => {
      const s = evidence[id];
      const downstream = allDependents(id).filter((d) => gapSet.has(d)).length;
      return { id, s, relevant: isGoalRelevant(id, goals) ? 1 : 0, downstream };
    })
    .sort(
      (a, b) =>
        b.relevant - a.relevant ||
        b.downstream - a.downstream ||
        b.s.incorrect - a.s.incorrect ||
        depth(a.id) - depth(b.id) ||
        a.id.localeCompare(b.id)
    );

  // Uncertain-only concepts ("I don't know") come after real gaps, framed as "not checked", never as wrong.
  const uncertain = summaries
    .filter((s) => s.scored === 0 && s.unknown > 0 && isGoalRelevant(s.conceptId, goals))
    .sort((a, b) => b.unknown - a.unknown || a.conceptId.localeCompare(b.conceptId));

  // Non-root gap concepts follow (shallow first). They matter when a root blocker has no reviewed lesson:
  // the learner is then routed to the nearest *available* lesson instead of a dead end.
  const rootSet = new Set(ranked.map((r) => r.id));
  const nonRoots = Array.from(gapSet)
    .filter((id) => !rootSet.has(id))
    .map((id) => evidence[id])
    .sort(
      (a, b) =>
        depth(a.conceptId) - depth(b.conceptId) ||
        b.incorrect - a.incorrect ||
        a.conceptId.localeCompare(b.conceptId)
    );

  const steps: RepairStep[] = [
    ...ranked.map((r) => stepFor(r.s, goals, gapSet)),
    ...nonRoots.map((s) => stepFor(s, goals, gapSet)),
    ...uncertain.map<RepairStep>((s) => ({
      conceptId: s.conceptId,
      topicId: getTopicForConcept(s.conceptId),
      title: getConceptName(s.conceptId),
      reason: 'You answered "I don\'t know". That is not counted as wrong; a short targeted check can clarify.',
      evidenceLine: evidenceLine(s),
      available: Boolean(getTopicForConcept(s.conceptId)),
    })),
  ];
  const top3 = steps.slice(0, 3);

  if (top3.length > 0) {
    const firstAvailable = top3.find((s) => s.available) ?? steps.find((s) => s.available);
    const firstOverall = top3[0];
    const unavailableNote =
      firstOverall && !firstOverall.available
        ? `${firstOverall.title} looks like the key gap, but no reviewed lesson exists for it yet. ${
            firstAvailable
              ? `The closest available lesson is ${firstAvailable.title}.`
              : 'Explore related topics in the meantime.'
          }`
        : undefined;
    if (firstAvailable) {
      return {
        kind: 'learn',
        reason: firstAvailable.reason,
        evidenceLine: firstAvailable.evidenceLine,
        conceptId: firstAvailable.conceptId,
        topicId: firstAvailable.topicId,
        unavailableNote,
        steps: top3,
      };
    }
    return {
      kind: 'explore',
      reason: unavailableNote ?? 'No reviewed lesson matches your current gaps yet.',
      evidenceLine: firstOverall.evidenceLine,
      conceptId: firstOverall.conceptId,
      unavailableNote,
      steps: top3,
    };
  }

  const checked = summaries.filter((s) => s.scored > 0);
  const demonstrated = checked.filter((s) => s.state === 'demonstrated_in_check');
  const unchecked = summaries.filter((s) => s.scored === 0);

  // No gaps: be honest about what was and was not checked.
  const relevantLesson = unchecked
    .filter((s) => getTopicForConcept(s.conceptId) && isGoalRelevant(s.conceptId, goals))
    .sort((a, b) => depth(a.conceptId) - depth(b.conceptId) || a.conceptId.localeCompare(b.conceptId))[0];
  const topicId = lastTopicId ?? (relevantLesson ? getTopicForConcept(relevantLesson.conceptId) : undefined);

  return {
    kind: topicId ? 'learn' : 'explore',
    reason:
      checked.length === 0
        ? 'There is not enough scored evidence yet to name a gap. Pick a topic, or run a short check.'
        : `No gaps showed up in what was checked (${demonstrated.length} concept${
            demonstrated.length === 1 ? '' : 's'
          } demonstrated in check; ${unchecked.length} not checked yet).`,
    conceptId: relevantLesson?.conceptId,
    topicId,
    steps: [],
  };
}

/** Minimal, scoped evidence for the AI tutor. No unrelated history, no ability score. */
export function projectEvidenceForTutor(
  profile: LearningProfile | null,
  evidence: Record<string, ConceptEvidenceSummary>,
  topicId: string
): TutorEvidenceProjection | null {
  if (!profile || profile.initialStatus === 'not_started' || profile.initialStatus === 'skipped') return null;
  const topicConcept = CONCEPTS.find((c) => c.topicId === topicId);
  if (!topicConcept) return null;
  const relevantIds = [topicConcept.id, ...topicConcept.prerequisites];
  const concepts = relevantIds
    .map((id) => evidence[id])
    .filter((s): s is ConceptEvidenceSummary => Boolean(s) && s.scored > 0)
    .map((s) => ({
      conceptId: s.conceptId,
      name: getConceptName(s.conceptId),
      state: s.state,
      correct: s.correct,
      incorrect: s.incorrect,
    }));
  if (concepts.length === 0 && profile.goals.length === 0) return null;
  return {
    goals: profile.goals,
    formatPreferences: profile.formatPreferences,
    topicId,
    concepts,
  };
}
