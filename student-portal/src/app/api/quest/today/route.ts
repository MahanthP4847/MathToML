import { NextRequest, NextResponse } from 'next/server';
import { getQuiz1Questions } from '@/data/quiz1Bank';
import {
  DAILY_QUEST_DEFAULT_SECONDS,
  DAILY_QUEST_EXTENDED_SECONDS,
  DAILY_QUEST_TIMEZONE,
  DAILY_QUEST_VERSION,
  getQuestDateKey,
  selectDailyQuestQuestion,
} from '@/lib/learning/dailyQuest';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getVerifiedServerUser } from '@/lib/supabase/server';
import { TimingMode, TopicId } from '@/types/portal';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: 'SUPABASE_NOT_CONFIGURED', message: 'Running in local supervised mode.' } },
      { status: 503 }
    );
  }

  const { supabase, user } = await getVerifiedServerUser();
  if (!supabase || !user) {
    return NextResponse.json(
      { error: { code: 'UNAUTHENTICATED', message: 'Sign in required.' } },
      { status: 401 }
    );
  }

  const dateKey = getQuestDateKey(new Date(), DAILY_QUEST_TIMEZONE);
  const { data: existing } = await supabase
    .from('daily_quests')
    .select('*')
    .eq('user_id', user.id)
    .eq('quest_date', dateKey)
    .maybeSingle();

  const { topicId, question } = existing
    ? {
        topicId: existing.topic_id as TopicId,
        question:
          getQuiz1Questions(existing.topic_id as TopicId).find(
            (q) => q.id === existing.question_id
          ) ?? getQuiz1Questions(existing.topic_id as TopicId)[0],
      }
    : selectDailyQuestQuestion(user.id, dateKey, {});

  const isTerminal =
    existing?.status === 'completed' ||
    existing?.status === 'expired' ||
    existing?.status === 'skipped';

  return NextResponse.json({
    quest: existing ?? {
      quest_date: dateKey,
      timezone: DAILY_QUEST_TIMEZONE,
      topic_id: topicId,
      question_id: question.id,
      version: DAILY_QUEST_VERSION,
      timing_mode: 'standard',
      duration_seconds: DAILY_QUEST_DEFAULT_SECONDS,
      status: 'available',
    },
    question: {
      id: question.id,
      topicId: question.topicId,
      prompt: question.prompt,
      latexPrompt: question.latexPrompt,
      options: question.options,
      ...(isTerminal
        ? { correctIndex: question.correctIndex, explanation: question.explanation }
        : {}),
    },
  });
}

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: 'SUPABASE_NOT_CONFIGURED', message: 'Running in local supervised mode.' } },
      { status: 503 }
    );
  }

  const { supabase, user } = await getVerifiedServerUser();
  if (!supabase || !user) {
    return NextResponse.json(
      { error: { code: 'UNAUTHENTICATED', message: 'Sign in required.' } },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_REQUEST', message: 'Malformed JSON body.' } },
      { status: 400 }
    );
  }

  const action = body.action;
  if (action !== 'start' && action !== 'submit' && action !== 'skip') {
    return NextResponse.json(
      { error: { code: 'INVALID_REQUEST', message: 'action must be start, submit, or skip.' } },
      { status: 400 }
    );
  }

  const dateKey = getQuestDateKey(new Date(), DAILY_QUEST_TIMEZONE);
  const { topicId, question } = selectDailyQuestQuestion(user.id, dateKey, {});

  const timingMode: TimingMode =
    body.timingMode === 'extended' || body.timingMode === 'untimed'
      ? body.timingMode
      : 'standard';
  const durationSeconds =
    timingMode === 'extended'
      ? DAILY_QUEST_EXTENDED_SECONDS
      : timingMode === 'untimed'
      ? 0
      : DAILY_QUEST_DEFAULT_SECONDS;

  const selectedOption =
    typeof body.selectedOption === 'number' && Number.isInteger(body.selectedOption)
      ? body.selectedOption
      : null;

  const nextStatus =
    action === 'start' ? 'in_progress' : action === 'skip' ? 'skipped' : 'completed';
  const isCorrect =
    nextStatus === 'completed' && selectedOption !== null
      ? selectedOption === question.correctIndex
      : false;

  const { data, error } = await supabase.rpc('upsert_daily_quest_state', {
    p_quest_date: dateKey,
    p_timezone: DAILY_QUEST_TIMEZONE,
    p_topic_id: topicId,
    p_question_id: question.id,
    p_version: DAILY_QUEST_VERSION,
    p_timing_mode: timingMode,
    p_duration_seconds: durationSeconds,
    p_status: nextStatus,
    p_selected_option: selectedOption,
    p_is_correct: isCorrect,
  });

  if (error) {
    return NextResponse.json(
      { error: { code: 'QUEST_UPDATE_FAILED', message: 'Could not update daily quest.' } },
      { status: 500 }
    );
  }

  return NextResponse.json({
    quest: data,
    ...(nextStatus !== 'in_progress'
      ? { correctIndex: question.correctIndex, explanation: question.explanation }
      : {}),
  });
}
