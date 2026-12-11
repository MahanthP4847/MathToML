import {
  CapabilityLevel,
  CapabilityProfile,
  EvidenceStatus,
  QuizQuestion,
  TimingMode,
  TopicId,
} from '@/types/portal';

export const QUIZ1_DEFAULT_DURATION_SECONDS = 300;
export const QUIZ1_EXTENDED_DURATION_SECONDS = 600;
export const QUIZ1_FORM_VERSION = 'q1-v2.0';

export interface EvaluateQuiz1Input {
  topicId: TopicId;
  questions: QuizQuestion[];
  answers: Array<number | null | undefined>;
  uncertainFlags?: boolean[];
  timingMode?: TimingMode;
  durationSeconds?: number;
  timeSpentSeconds: number;
  submittedVia: 'manual' | 'timeout';
  attemptId?: string;
  completedAt?: string;
}

export function getCapabilityLevel(percentage: number): CapabilityLevel {
  if (percentage >= 80) return 'Advanced';
  if (percentage >= 50) return 'Intermediate';
  return 'Beginner';
}

export function getSuggestedRefreshLabel(
  answeredCount: number,
  percentage: number
): { label: string; evidenceStatus: EvidenceStatus } {
  if (answeredCount === 0) {
    return {
      label: 'Insufficient evidence (0 answered)',
      evidenceStatus: 'insufficient_evidence',
    };
  }
  if (percentage >= 80) {
    return {
      label: 'Likely comfortable — optional fast review',
      evidenceStatus: 'needs_refresh',
    };
  }
  if (percentage >= 50) {
    return {
      label: 'Targeted refresher suggested',
      evidenceStatus: 'needs_refresh',
    };
  }
  return {
    label: 'Foundations refresher suggested',
    evidenceStatus: 'needs_refresh',
  };
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function evaluateQuiz1(input: EvaluateQuiz1Input): CapabilityProfile {
  const {
    topicId,
    questions,
    answers,
    uncertainFlags = [],
    timingMode = 'standard',
    durationSeconds,
    timeSpentSeconds,
    submittedVia,
    attemptId,
    completedAt,
  } = input;

  const total = questions.length;
  let score = 0;
  let answeredCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const weakSet = new Set<string>();
  const uncertainSet = new Set<string>();
  const strongSet = new Set<string>();

  questions.forEach((question, idx) => {
    const selected = answers[idx];
    const markedUncertain = uncertainFlags[idx] === true;
    const hasAnswer = typeof selected === 'number' && Number.isInteger(selected) && selected >= 0;

    if (!hasAnswer || markedUncertain) {
      unansweredCount += 1;
      uncertainSet.add(question.conceptTag);
      weakSet.add(question.conceptTag);
      return;
    }

    answeredCount += 1;
    const isCorrect = selected === question.correctIndex;
    if (isCorrect) {
      score += 1;
      strongSet.add(question.conceptTag);
    } else {
      incorrectCount += 1;
      weakSet.add(question.conceptTag);
    }
  });

  // If a conceptTag appeared in both weak/uncertain and strong, keep it in weakConcepts only
  for (const weak of weakSet) {
    strongSet.delete(weak);
  }

  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const level = getCapabilityLevel(percentage);
  const { label: suggestedRefreshLabel, evidenceStatus } = getSuggestedRefreshLabel(
    answeredCount,
    percentage
  );

  const maxCap =
    timingMode === 'untimed'
      ? 3600
      : durationSeconds && durationSeconds > 0
      ? durationSeconds
      : QUIZ1_EXTENDED_DURATION_SECONDS;
  const clampedTime = Number.isFinite(timeSpentSeconds)
    ? Math.max(0, Math.min(maxCap, Math.round(timeSpentSeconds)))
    : 0;

  return {
    attemptId: attemptId ?? `q1-${topicId}-${Date.now()}`,
    topicId,
    score,
    total,
    answeredCount,
    incorrectCount,
    unansweredCount,
    percentage,
    level,
    suggestedRefreshLabel,
    evidenceStatus,
    weakConcepts: Array.from(weakSet),
    uncertainConcepts: Array.from(uncertainSet),
    strongConcepts: Array.from(strongSet),
    timingMode,
    timeSpentSeconds: clampedTime,
    submittedVia,
    formVersion: QUIZ1_FORM_VERSION,
    completedAt: completedAt ?? new Date().toISOString(),
  };
}
