import { TOPIC_NODES } from '@/data/curriculum';
import { getQuiz1Questions } from '@/data/quiz1Bank';
import { CapabilityProfile, DailyQuestRecord, QuizQuestion, TimingMode, TopicId } from '@/types/portal';

export const DAILY_QUEST_TIMEZONE = 'Asia/Kolkata';
export const DAILY_QUEST_DEFAULT_SECONDS = 300;
export const DAILY_QUEST_EXTENDED_SECONDS = 600;
export const DAILY_QUEST_VERSION = 'v1.0';

/**
 * Returns YYYY-MM-DD in the pilot timezone (Asia/Kolkata by default).
 * Deterministic across browser locales.
 */
export function getQuestDateKey(
  now: Date = new Date(),
  timeZone: string = DAILY_QUEST_TIMEZONE
): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

function stableHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Deterministically selects one reviewed question for (studentId, dateKey).
 * Prioritizes topics with recent recorded gaps when available; otherwise picks from reviewed catalog.
 */
export function selectDailyQuestQuestion(
  studentId: string,
  dateKey: string,
  capabilityProfiles: Record<string, CapabilityProfile>
): { topicId: TopicId; question: QuizQuestion } {
  // Gather candidate topics with weak/uncertain concepts first
  const gapTopicIds = Object.values(capabilityProfiles)
    .filter((p) => p.weakConcepts.length > 0 || (p.uncertainConcepts?.length ?? 0) > 0)
    .map((p) => p.topicId)
    .sort();

  const candidateTopicIds: TopicId[] =
    gapTopicIds.length > 0
      ? gapTopicIds
      : TOPIC_NODES.map((n) => n.id);

  const seed = stableHash(`${studentId}::${dateKey}::${DAILY_QUEST_VERSION}`);
  const topicId = candidateTopicIds[seed % candidateTopicIds.length];
  const questions = getQuiz1Questions(topicId);
  const question = questions[Math.floor(seed / candidateTopicIds.length) % questions.length];

  return { topicId, question };
}

export function createDailyQuestRecord(
  studentId: string,
  dateKey: string,
  capabilityProfiles: Record<string, CapabilityProfile>,
  defaultTiming: TimingMode = 'standard',
  timeZone: string = DAILY_QUEST_TIMEZONE
): DailyQuestRecord {
  const { topicId, question } = selectDailyQuestQuestion(studentId, dateKey, capabilityProfiles);
  const durationSeconds =
    defaultTiming === 'extended'
      ? DAILY_QUEST_EXTENDED_SECONDS
      : defaultTiming === 'untimed'
      ? 0
      : DAILY_QUEST_DEFAULT_SECONDS;

  return {
    id: `quest-${dateKey}-${question.id}`,
    dateKey,
    timezone: timeZone,
    topicId,
    questionId: question.id,
    version: DAILY_QUEST_VERSION,
    timingMode: defaultTiming,
    durationSeconds,
    status: 'available',
    selectedOption: null,
  };
}
