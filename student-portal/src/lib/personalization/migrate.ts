import { CONCEPTS } from './concepts';
import { computeConceptEvidence, stateFromCounts } from './evidence';
import type {
  AssessmentAttempt,
  ConceptEvidenceSummary,
  FormatPreference,
  InitialStatus,
  LearningGoal,
  LearningProfile,
} from './types';
import type {
  AcademicProfile,
  CapabilityProfile,
  LearningFormatPreference,
  MasteryResult,
} from '@/types/portal';

const VALID_GOALS = new Set<LearningGoal>([
  'understand-ml',
  'strengthen-math',
  'understand-implementation',
]);

const VALID_PERSONALIZATION_FORMATS = new Set<FormatPreference>([
  'worked-examples',
  'visual',
  'video',
  'text',
]);

const VALID_INITIAL_STATUS = new Set<InitialStatus>([
  'not_started',
  'in_progress',
  'partial',
  'completed',
  'skipped',
]);

export function createDefaultLearningProfile(ownerId: string): LearningProfile {
  return {
    ownerId,
    goals: [],
    formatPreferences: [],
    initialStatus: 'not_started',
    version: 1,
  };
}

export function mapAcademicFormatsToPersonalization(
  formats: LearningFormatPreference[] | undefined
): FormatPreference[] {
  if (!Array.isArray(formats)) return [];
  const mapped = new Set<FormatPreference>();
  for (const fmt of formats) {
    if (fmt === 'text') mapped.add('worked-examples');
    else if (fmt === 'visual') mapped.add('visual');
    else if (fmt === 'video') mapped.add('video');
    else if (fmt === 'flashcards') mapped.add('text');
  }
  return Array.from(mapped);
}

export function mapPersonalizationFormatsToAcademic(
  formats: FormatPreference[]
): LearningFormatPreference[] {
  if (formats.length === 0) return ['no-preference'];
  const mapped = new Set<LearningFormatPreference>();
  for (const fmt of formats) {
    if (fmt === 'worked-examples' || fmt === 'text') mapped.add('text');
    else if (fmt === 'visual') mapped.add('visual');
    else if (fmt === 'video') mapped.add('video');
  }
  return mapped.size > 0 ? Array.from(mapped) : ['no-preference'];
}

/**
 * Safely migrate or sanitize a user's `LearningProfile` without ever copying history across owners
 * or inventing unassessed scores.
 */
export function migrateLearningProfile(params: {
  ownerId: string;
  rawLearningProfile: unknown;
  academicProfile: AcademicProfile;
  attempts: AssessmentAttempt[];
}): LearningProfile {
  const { ownerId, rawLearningProfile, academicProfile, attempts } = params;
  const fallback = createDefaultLearningProfile(ownerId);

  const submittedInitial = attempts.some(
    (a) => a.ownerId === ownerId && a.kind === 'initial_profile' && a.status === 'submitted'
  );
  const activeInitial = attempts.find(
    (a) => a.ownerId === ownerId && a.kind === 'initial_profile' && a.status === 'in_progress'
  );

  if (typeof rawLearningProfile === 'object' && rawLearningProfile !== null && !Array.isArray(rawLearningProfile)) {
    const raw = rawLearningProfile as Record<string, unknown>;
    // Never import another user's or demo user's profile
    if (typeof raw.ownerId === 'string' && raw.ownerId.length > 0 && raw.ownerId !== ownerId) {
      return fallback;
    }

    const goals = Array.isArray(raw.goals)
      ? raw.goals.filter((g): g is LearningGoal => typeof g === 'string' && VALID_GOALS.has(g as LearningGoal))
      : [];

    const formatPreferences = Array.isArray(raw.formatPreferences)
      ? raw.formatPreferences.filter(
          (f): f is FormatPreference =>
            typeof f === 'string' && VALID_PERSONALIZATION_FORMATS.has(f as FormatPreference)
        )
      : mapAcademicFormatsToPersonalization(academicProfile.formatPreferences);

    let initialStatus: InitialStatus =
      typeof raw.initialStatus === 'string' && VALID_INITIAL_STATUS.has(raw.initialStatus as InitialStatus)
        ? (raw.initialStatus as InitialStatus)
        : 'not_started';

    if (submittedInitial) {
      initialStatus = 'completed';
    } else if (activeInitial) {
      initialStatus = 'in_progress';
    }

    return {
      ownerId,
      goals,
      formatPreferences,
      initialStatus,
      activeAttemptId:
        typeof raw.activeAttemptId === 'string' && raw.activeAttemptId.length > 0
          ? raw.activeAttemptId
          : activeInitial?.id,
      lastTopicId: typeof raw.lastTopicId === 'string' ? raw.lastTopicId : undefined,
      lastSection: raw.lastSection === 'learn' || raw.lastSection === 'practice' ? raw.lastSection : undefined,
      lastConceptId: typeof raw.lastConceptId === 'string' ? raw.lastConceptId : undefined,
      version: typeof raw.version === 'number' && Number.isFinite(raw.version) ? raw.version : 1,
    };
  }

  // Additive migration from v3 state without `learningProfile`
  const inferredStatus: InitialStatus = submittedInitial
    ? 'completed'
    : activeInitial
    ? 'in_progress'
    : academicProfile.completedOnboarding
    ? 'skipped'
    : 'not_started';

  return {
    ownerId,
    goals: [],
    formatPreferences: mapAcademicFormatsToPersonalization(academicProfile.formatPreferences),
    initialStatus: inferredStatus,
    activeAttemptId: activeInitial?.id,
    version: 1,
  };
}

/**
 * Derive concept-level evidence primarily from canonical `AssessmentAttempt[]`,
 * falling back only to pre-existing `masteryResults` / `capabilityProfiles` for topics
 * that have no canonical attempt observations yet. Never fabricates scores.
 */
export function buildMergedConceptEvidence(params: {
  attempts: AssessmentAttempt[];
  capabilityProfiles: Record<string, CapabilityProfile>;
  masteryResults: Record<string, MasteryResult>;
}): Record<string, ConceptEvidenceSummary> {
  const base = computeConceptEvidence(params.attempts);

  for (const concept of CONCEPTS) {
    const topicId = concept.topicId;
    if (!topicId) continue;

    const current = base[concept.id];
    if (current && (current.scored > 0 || current.unknown > 0 || current.attemptIds.length > 0)) {
      continue;
    }

    const mastery = params.masteryResults[topicId];
    if (mastery && mastery.total > 0) {
      const correct = Math.max(0, Math.min(mastery.total, mastery.score));
      const incorrect = Math.max(0, mastery.total - correct);
      base[concept.id] = {
        conceptId: concept.id,
        state:
          mastery.passed && incorrect === 0 && correct >= 2
            ? 'demonstrated_in_check'
            : stateFromCounts(correct, incorrect),
        correct,
        incorrect,
        unknown: 0,
        scored: correct + incorrect,
        attemptIds: mastery.attemptId ? [mastery.attemptId] : [`legacy-q2-${topicId}`],
        updatedAt: mastery.completedAt,
      };
      continue;
    }

    const cap = params.capabilityProfiles[topicId];
    const answered = cap ? cap.answeredCount ?? cap.total : 0;
    if (cap && answered > 0) {
      const correct = Math.max(0, cap.score);
      const unknown = Math.max(0, cap.unansweredCount ?? 0);
      const incorrect = Math.max(
        0,
        cap.incorrectCount ?? Math.max(0, answered - correct)
      );
      base[concept.id] = {
        conceptId: concept.id,
        state: stateFromCounts(correct, incorrect),
        correct,
        incorrect,
        unknown,
        scored: correct + incorrect,
        attemptIds: cap.attemptId ? [cap.attemptId] : [`legacy-q1-${topicId}`],
        updatedAt: cap.completedAt,
      };
    }
  }

  return base;
}
