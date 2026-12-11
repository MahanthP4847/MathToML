import { CapabilityProfile, MasteryResult, QuizQuestion, TopicId } from '@/types/portal';

export const MASTERY_PASS_THRESHOLD = 70;
export const QUIZ2_FORM_VERSION = 'q2-v2.0';

export function evaluateQuiz2(
  topicId: TopicId,
  questions: QuizQuestion[],
  answers: Record<string, number>,
  quiz1Profile?: CapabilityProfile,
  previousAttemptCount = 0
): MasteryResult {
  const total = questions.length;
  let score = 0;
  const weakConceptSet = new Set<string>();

  const questionResults = questions.map((question) => {
    const rawAnswer = Object.prototype.hasOwnProperty.call(answers, question.id)
      ? answers[question.id]
      : -1;
    const selectedIndex =
      typeof rawAnswer === 'number' && Number.isInteger(rawAnswer) ? rawAnswer : -1;
    const isCorrect = selectedIndex === question.correctIndex;

    if (isCorrect) {
      score += 1;
    } else if (question.conceptTag) {
      weakConceptSet.add(question.conceptTag);
    }

    return {
      questionId: question.id,
      selectedIndex,
      correctIndex: question.correctIndex,
      isCorrect,
      explanation: question.explanation,
    };
  });

  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = percentage >= MASTERY_PASS_THRESHOLD;
  const verdict: MasteryResult['verdict'] = passed ? 'Mastered' : 'Needs Review';
  const passLabel = passed ? 'Concept check passed' : 'Needs further review';

  // Only compute difference if a valid Quiz 1 check with >=1 answered question exists
  const hasComparableQuiz1 =
    Boolean(quiz1Profile) && (quiz1Profile?.answeredCount ?? quiz1Profile?.total ?? 0) > 0;
  const deltaVsQuiz1 =
    hasComparableQuiz1 && quiz1Profile ? percentage - quiz1Profile.percentage : null;

  const attemptNumber = Math.max(1, previousAttemptCount + 1);

  return {
    attemptId: `q2-${topicId}-${Date.now()}`,
    attemptNumber,
    isRepeat: attemptNumber > 1,
    formVersion: QUIZ2_FORM_VERSION,
    topicId,
    score,
    total,
    percentage,
    passed,
    verdict,
    passLabel,
    deltaVsQuiz1,
    weakConcepts: Array.from(weakConceptSet),
    questionResults,
    completedAt: new Date().toISOString(),
  };
}
