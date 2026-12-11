import { NextRequest, NextResponse } from 'next/server';
import { TOPIC_NODES } from '@/data/curriculum';
import { getQuiz1Questions } from '@/data/quiz1Bank';
import { getQuiz2ForTopic } from '@/data/quiz2Bank';
import {
  QUIZ1_DEFAULT_DURATION_SECONDS,
  QUIZ1_EXTENDED_DURATION_SECONDS,
  QUIZ1_FORM_VERSION,
} from '@/lib/quizScoring';
import { QUIZ2_FORM_VERSION } from '@/lib/masteryScoring';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getVerifiedServerUser } from '@/lib/supabase/server';
import { TimingMode, TopicId } from '@/types/portal';

export const dynamic = 'force-dynamic';

const VALID_TOPICS = new Set<string>(TOPIC_NODES.map((n) => n.id));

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

  const topicId = typeof body.topicId === 'string' ? body.topicId : '';
  if (!VALID_TOPICS.has(topicId)) {
    return NextResponse.json(
      { error: { code: 'INVALID_REQUEST', message: 'Unknown topicId.' } },
      { status: 400 }
    );
  }

  const kind = body.kind === 'quiz2' ? 'quiz2' : body.kind === 'quiz1' ? 'quiz1' : null;
  if (!kind) {
    return NextResponse.json(
      { error: { code: 'INVALID_REQUEST', message: 'kind must be "quiz1" or "quiz2".' } },
      { status: 400 }
    );
  }

  const timingMode: TimingMode =
    kind === 'quiz2'
      ? 'untimed'
      : body.timingMode === 'extended' || body.timingMode === 'untimed'
      ? body.timingMode
      : 'standard';

  const durationSeconds =
    timingMode === 'extended'
      ? QUIZ1_EXTENDED_DURATION_SECONDS
      : timingMode === 'untimed'
      ? 0
      : QUIZ1_DEFAULT_DURATION_SECONDS;

  const bank =
    kind === 'quiz1'
      ? getQuiz1Questions(topicId as TopicId)
      : getQuiz2ForTopic(topicId as TopicId);

  const formVersion = kind === 'quiz1' ? QUIZ1_FORM_VERSION : QUIZ2_FORM_VERSION;

  const { data, error } = await supabase.rpc('start_assessment_attempt', {
    p_topic_id: topicId,
    p_kind: kind,
    p_form_id: `${kind}-${topicId}`,
    p_content_version: formVersion,
    p_timing_mode: timingMode,
    p_total: bank.length,
    p_duration_seconds: durationSeconds,
  });

  if (error || !data) {
    return NextResponse.json(
      { error: { code: 'ATTEMPT_CREATE_FAILED', message: 'Could not start assessment attempt.' } },
      { status: 500 }
    );
  }

  // Strip correctIndex and explanation so answer keys remain server-only during active checks
  const safeQuestions = bank.map((q) => ({
    id: q.id,
    topicId: q.topicId,
    conceptTag: q.conceptTag,
    prompt: q.prompt,
    latexPrompt: q.latexPrompt,
    options: q.options,
  }));

  return NextResponse.json({
    attempt: data,
    questions: safeQuestions,
  });
}
