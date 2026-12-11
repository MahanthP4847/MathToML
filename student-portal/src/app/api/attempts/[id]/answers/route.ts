import { NextRequest, NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getVerifiedServerUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function PUT(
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

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_REQUEST', message: 'Malformed JSON body.' } },
      { status: 400 }
    );
  }

  const questionId = typeof body.questionId === 'string' ? body.questionId.trim() : '';
  if (!questionId) {
    return NextResponse.json(
      { error: { code: 'INVALID_REQUEST', message: 'questionId is required.' } },
      { status: 400 }
    );
  }

  const selectedOption =
    typeof body.selectedOption === 'number' && Number.isInteger(body.selectedOption)
      ? body.selectedOption
      : null;
  const isUncertain = body.isUncertain === true;

  // RLS policy guarantees attempt belongs to auth.uid(), is active, and is before deadline_at
  const { error } = await supabase.from('attempt_answers').upsert(
    {
      attempt_id: attemptId,
      question_id: questionId,
      selected_option: isUncertain ? null : selectedOption,
      is_uncertain: isUncertain,
      answered_at: new Date().toISOString(),
    },
    { onConflict: 'attempt_id,question_id' }
  );

  if (error) {
    return NextResponse.json(
      {
        error: {
          code: 'ANSWER_SAVE_REJECTED',
          message: 'Attempt is not active, expired, or not owned by the current user.',
        },
      },
      { status: 409 }
    );
  }

  return NextResponse.json({ ok: true, attemptId, questionId });
}
