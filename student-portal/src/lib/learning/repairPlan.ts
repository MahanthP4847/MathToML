import { getTopicById } from '@/data/curriculum';
import { getQuiz1Questions } from '@/data/quiz1Bank';
import { getDirectPrerequisiteEdges } from '@/lib/learning/graph';
import { CapabilityProfile, RepairUnit, StudioTab, TopicId } from '@/types/portal';

export interface RepairPlanResult {
  topicId: TopicId;
  isPersonalized: boolean;
  summaryText: string;
  prioritizedUnits: RepairUnit[];
  allUnits: RepairUnit[];
  alreadyCheckedConcepts: string[];
}

function inferTabForConcept(conceptTag: string): { tab: StudioTab; anchor: string; minutes: number } {
  const lower = conceptTag.toLowerCase();
  if (
    lower.includes('shape') ||
    lower.includes('transpose') ||
    lower.includes('numpy') ||
    lower.includes('matmul') ||
    lower.includes('vectorized') ||
    lower.includes('code') ||
    lower.includes('overflow') ||
    lower.includes('max-shift')
  ) {
    return { tab: 'code', anchor: 'code-xray', minutes: 4 };
  }
  if (
    lower.includes('rate') ||
    lower.includes('diverge') ||
    lower.includes('oscillat') ||
    lower.includes('step size') ||
    lower.includes('convergence') ||
    lower.includes('temperature') ||
    lower.includes('variance')
  ) {
    return { tab: 'experiment', anchor: 'simulator', minutes: 4 };
  }
  if (
    lower.includes('symbol') ||
    lower.includes('derivative') ||
    lower.includes('chain') ||
    lower.includes('formula') ||
    lower.includes('eigen') ||
    lower.includes('log') ||
    lower.includes('sign')
  ) {
    return { tab: 'math', anchor: 'math-steps', minutes: 3 };
  }
  return { tab: 'understand', anchor: 'ladder', minutes: 3 };
}

/**
 * Deterministic "Fix Only What You Forgot" repair plan generator (Spec S05).
 * Orders prerequisite refreshers before target ML application units,
 * distinguishes incorrect vs uncertain/unanswered observations,
 * and returns a clearly labeled non-personalized default plan when unassessed.
 */
export function buildRepairPlan(
  topicId: TopicId,
  profile?: CapabilityProfile | null
): RepairPlanResult {
  const topic = getTopicById(topicId);
  const prereqEdges = getDirectPrerequisiteEdges(topicId);
  const quizQuestions = getQuiz1Questions(topicId);

  // Build default authored path when no diagnostic evidence exists
  if (!profile) {
    const defaultUnits: RepairUnit[] = [
      {
        id: `${topicId}-default-understand`,
        conceptId: 'core-intuition',
        topicId,
        title: `Understand ${topic.shortTitle} intuition & 4-step ladder`,
        dependsOn: [],
        tab: 'understand',
        anchor: 'ladder',
        estimatedMinutes: 3,
        reason: 'Suggested starting path (no Quick Check taken yet — not personalized).',
        evidenceKind: 'default',
      },
      {
        id: `${topicId}-default-math`,
        conceptId: 'symbols-and-steps',
        topicId,
        title: `Translate symbols & expand ${topic.shortTitle} steps`,
        dependsOn: [`${topicId}-default-understand`],
        tab: 'math',
        anchor: 'math-steps',
        estimatedMinutes: 4,
        reason: 'Core mathematical notation and step-by-step derivation.',
        evidenceKind: 'default',
      },
      {
        id: `${topicId}-default-code`,
        conceptId: 'math-to-code',
        topicId,
        title: `Inspect equation-to-code X-Ray & tensor shapes`,
        dependsOn: [`${topicId}-default-math`],
        tab: 'code',
        anchor: 'code-xray',
        estimatedMinutes: 4,
        reason: 'Connect formula terms to executable NumPy/PyTorch lines.',
        evidenceKind: 'default',
      },
      {
        id: `${topicId}-default-experiment`,
        conceptId: 'interactive-experiment',
        topicId,
        title: `Test parameter behavior in the interactive simulator`,
        dependsOn: [`${topicId}-default-code`],
        tab: 'experiment',
        anchor: 'simulator',
        estimatedMinutes: 4,
        reason: 'Predict and observe how parameters change outputs.',
        evidenceKind: 'default',
      },
    ];

    return {
      topicId,
      isPersonalized: false,
      summaryText:
        'Default suggested path. Take the optional 5-minute Quick Check to tailor this plan to specific concept gaps.',
      prioritizedUnits: defaultUnits.slice(0, 3),
      allUnits: defaultUnits,
      alreadyCheckedConcepts: [],
    };
  }

  const uncertainSet = new Set(profile.uncertainConcepts ?? []);
  const incorrectConcepts = profile.weakConcepts.filter((c) => !uncertainSet.has(c));
  const uncertainConcepts = Array.from(uncertainSet);

  // Map concept tags to prerequisiteNodeId from quiz1Bank or concept keyword bridge
  const conceptPrereqMap = new Map<string, TopicId>();
  for (const q of quizQuestions) {
    if (q.prerequisiteNodeId) {
      conceptPrereqMap.set(q.conceptTag, q.prerequisiteNodeId);
    }
  }

  const inferPrerequisiteTopic = (conceptTag: string): TopicId | undefined => {
    const explicit = conceptPrereqMap.get(conceptTag);
    if (explicit && explicit !== topicId) return explicit;
    if (prereqEdges.length === 0) return undefined;
    const lower = conceptTag.toLowerCase();
    for (const edge of prereqEdges) {
      const preId = edge.prerequisiteId;
      if (preId === 'partial-derivatives' && (lower.includes('gradient') || lower.includes('slope') || lower.includes('partial') || lower.includes('sign'))) {
        return preId;
      }
      if (preId === 'chain-rule' && (lower.includes('chain') || lower.includes('backprop') || lower.includes('derivative'))) {
        return preId;
      }
      if (preId === 'matrix-mult-transpose' && (lower.includes('shape') || lower.includes('transpose') || lower.includes('matrix') || lower.includes('batch') || lower.includes('vector'))) {
        return preId;
      }
      if (preId === 'variance-covariance' && (lower.includes('mean') || lower.includes('center') || lower.includes('cov') || lower.includes('variance'))) {
        return preId;
      }
      if (preId === 'eigen-basics' && (lower.includes('eigen') || lower.includes('spectral') || lower.includes('principal'))) {
        return preId;
      }
      if (preId === 'dot-product-projections' && (lower.includes('proj') || lower.includes('dot') || lower.includes('compress'))) {
        return preId;
      }
      if (preId === 'log-probability' && (lower.includes('log') || lower.includes('prob') || lower.includes('entropy') || lower.includes('overflow'))) {
        return preId;
      }
    }
    return undefined;
  };

  const units: RepairUnit[] = [];
  const seenIds = new Set<string>();

  const addUnit = (
    conceptTag: string,
    evidenceKind: 'incorrect' | 'uncertain'
  ) => {
    const slug = conceptTag.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const unitId = `${topicId}-${slug}`;
    if (seenIds.has(unitId)) return;
    seenIds.add(unitId);

    const prereqId = inferPrerequisiteTopic(conceptTag);
    const { tab, anchor, minutes } = inferTabForConcept(conceptTag);
    const prereqNode = prereqId ? getTopicById(prereqId) : null;

    units.push({
      id: unitId,
      conceptId: conceptTag,
      topicId,
      prerequisiteTopicId: prereqId && prereqId !== topicId ? prereqId : undefined,
      title: prereqNode && prereqNode.id !== topicId
        ? `${conceptTag} (uses ${prereqNode.shortTitle})`
        : conceptTag,
      dependsOn: prereqId && prereqId !== topicId ? [prereqId] : [],
      tab,
      anchor,
      estimatedMinutes: minutes,
      reason:
        evidenceKind === 'incorrect'
          ? 'Incorrect response in Quick Check — targeted refresher recommended.'
          : 'Not answered / marked uncertain — brief check suggested (not confirmed weak).',
      evidenceKind,
    });
  };

  for (const concept of incorrectConcepts) {
    addUnit(concept, 'incorrect');
  }
  for (const concept of uncertainConcepts) {
    addUnit(concept, 'uncertain');
  }

  // Order by: (1) units with prerequisite dependencies first, (2) incorrect before uncertain
  const prereqOrder = new Map<TopicId, number>(
    prereqEdges.map((edge, idx) => [edge.prerequisiteId, idx])
  );

  units.sort((a, b) => {
    const aHasPrereq = a.prerequisiteTopicId ? 0 : 1;
    const bHasPrereq = b.prerequisiteTopicId ? 0 : 1;
    if (aHasPrereq !== bHasPrereq) return aHasPrereq - bHasPrereq;

    if (a.prerequisiteTopicId && b.prerequisiteTopicId) {
      const aRank = prereqOrder.get(a.prerequisiteTopicId) ?? 99;
      const bRank = prereqOrder.get(b.prerequisiteTopicId) ?? 99;
      if (aRank !== bRank) return aRank - bRank;
    }

    if (a.evidenceKind !== b.evidenceKind) {
      return a.evidenceKind === 'incorrect' ? -1 : 1;
    }
    return 0;
  });

  if (units.length === 0) {
    const fastReviewUnit: RepairUnit = {
      id: `${topicId}-fast-review`,
      conceptId: 'fast-review',
      topicId,
      title: `Quick visual review & independent concept check for ${topic.shortTitle}`,
      dependsOn: [],
      tab: 'review',
      anchor: 'visual-guide',
      estimatedMinutes: 3,
      reason: 'No gap detected in this limited 5-question check (not full mastery).',
      evidenceKind: 'default',
    };
    return {
      topicId,
      isPersonalized: true,
      summaryText:
        'No gaps detected in this 5-question Quick Check. You can do a fast visual review or proceed to the independent concept check.',
      prioritizedUnits: [fastReviewUnit],
      allUnits: [fastReviewUnit],
      alreadyCheckedConcepts: profile.strongConcepts,
    };
  }

  const answered = profile.answeredCount ?? profile.total;
  const hasEvidence = answered > 0;
  const summaryText = !hasEvidence
    ? 'Insufficient evidence (0 questions answered). Suggested units below are marked for a brief check — not personalized.'
    : `Based on your Quick Check (${profile.score}/${profile.total} correct), focus on ${Math.min(3, units.length)} prioritized step${units.length === 1 ? '' : 's'} below.`;

  return {
    topicId,
    isPersonalized: hasEvidence,
    summaryText,
    prioritizedUnits: units.slice(0, 3),
    allUnits: units,
    alreadyCheckedConcepts: profile.strongConcepts,
  };
}
