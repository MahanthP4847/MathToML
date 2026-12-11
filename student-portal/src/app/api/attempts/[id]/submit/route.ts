import { NextRequest, NextResponse } from 'next/server';
import { getQuiz1Questions } from '@/data/quiz1Bank';
import { getQuiz2ForTopic } from '@/data/quiz2Bank';
import { evaluateQuiz1 } from '@/lib/quizScoring';
import { evaluateQuiz2 } from '@/lib/masteryScoring';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getVerifiedServerUser } from '@/lib/supabase/server';
import { CapabilityProfile, TimingMode, TopicId } from '@/types/portal';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id: attemptId } = await context.params;

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  // Load owned attempt via RLS
  const { data: attempt, error: attemptErr } = await supabase
    .from('assessment_attempts')
    .select('*')
    .eq('id', attemptId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (attemptErr || !attempt) {
    return NextResponse.json(
      { error: { code: 'NOT_FOUND', message: 'Assessment attempt not found.' } },
      { status: 404 }
    );
  }

  // Idempotent return if already finalized
  if (attempt.status !== 'active') {
    return NextResponse.json({ attempt, result: attempt.evidence });
  }

  // Load saved server-side answers
  const { data: savedRows } = await supabase
    .from('attempt_answers')
    .select('question_id, selected_option, is_uncertain')
    .eq('attempt_id', attemptId);

  const answerMap = new Map<string, { selected: number | null; uncertain: boolean }>();
  for (const row of savedRows ?? []) {
    answerMap.set(String(row.question_id), {
      selected: typeof row.selected_option === 'number' ? row.selected_option : null,
      uncertain: row.is_uncertain === true,
    });
  }

  const topicId = attempt.topic_id as TopicId;
  const deadlineMs = attempt.deadline_at ? Date.parse(attempt.deadline_at) : null;
  const expired = deadlineMs !== null && Date.now() > deadlineMs;
  const submittedVia: 'manual' | 'timeout' =
    expired || body.submittedVia === 'timeout' ? 'timeout' : 'manual';
  const terminalStatus = expired ? 'expired' : 'submitted';

  const startedMs = Date.parse(attempt.started_at);
  const timeSpentSeconds = Number.isFinite(startedMs)
    ? Math.max(0, Math.round((Date.now() - startedMs) / 1000))
    : 0;

  if (attempt.kind === 'quiz1') {
    const questions = getQuiz1Questions(topicId);
    const answers = questions.map((q) => answerMap.get(q.id)?.selected ?? null);
    const uncertainFlags = questions.map((q) => answerMap.get(q.id)?.uncertain ?? false);

    const profile = evaluateQuiz1({
      topicId,
      questions,
      answers,
      uncertainFlags,
      timingMode: attempt.timing_mode as TimingMode,
      timeSpentSeconds,
      submittedVia,
      attemptId,
    });

    const { data: finalized, error: finErr } = await supabase.rpc('finalize_assessment_attempt', {
      p_attempt_id: attemptId,
      p_score: profile.score,
      p_evidence: profile,
      p_submitted_via: submittedVia,
      p_terminal_status: terminalStatus,
    });

    if (finErr) {
      return NextResponse.json(
        { error: { code: 'FINALIZE_FAILED', message: 'Could not finalize attempt.' } },
        { status: 500 }
      );
    }

    return NextResponse.json({ attempt: finalized, result: profile });
  }

  // Quiz 2 server-side authoritative scoring
  const questions = getQuiz2ForTopic(topicId);
  const answersRecord: Record<string, number> = {};
  for (const q of questions) {
    const entry = answerMap.get(q.id);
    if (entry && typeof entry.selected === 'number') {
      answersRecord[q.id] = entry.selected;
    }
  }

  // Fetch latest owned Quiz 1 profile & prior Quiz 2 count for honest delta & repeat flag
  const [latestQ1, priorQ2] = await Promise.all([
    supabase
      .from('assessment_attempts')
      .select('evidence')
      .eq('user_id', user.id)
      .eq('topic_id', topicId)
      .eq('kind', 'quiz1')
      .in('status', ['submitted', 'expired'])
      .order('submitted_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('assessment_attempts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('topic_id', topicId)
      .eq('kind', 'quiz2')
      .in('status', ['submitted', 'expired']),
  ]);

  const quiz1Profile = (latestQ1.data?.evidence as CapabilityProfile | undefined) ?? undefined;
  const previousAttempts = priorQ2.count ?? 0;

  const masteryResult = evaluateQuiz2(
    topicId,
    questions,
    answersRecord,
    quiz1Profile,
    previousAttempts
  );

  const { data: finalized, error: finErr } = await supabase.rpc('finalize_assessment_attempt', {
    p_attempt_id: attemptId,
    p_score: masteryResult.score,
    p_evidence: masteryResult,
    p_submitted_via: 'manual',
    p_terminal_status: 'submitted',
  });

  if (finErr) {
    return NextResponse.json(
      { error: { code: 'FINALIZE_FAILED', message: 'Could not finalize Quiz 2 attempt.' } },
      { status: 500 }
    );
  }

  return NextResponse.json({ attempt: finalized, result: masteryResult });
}
