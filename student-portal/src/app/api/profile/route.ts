import { NextRequest, NextResponse } from 'next/server';
import { getVerifiedServerUser } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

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

  const [profileRes, attemptsRes, questsRes, progressRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase
      .from('assessment_attempts')
      .select('*')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .limit(50),
    supabase
      .from('daily_quests')
      .select('*')
      .eq('user_id', user.id)
      .order('quest_date', { ascending: false })
      .limit(14),
    supabase.from('learning_progress').select('*').eq('user_id', user.id).limit(100),
  ]);

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email ?? '',
      name:
        (profileRes.data?.display_name as string | undefined) ||
        (user.user_metadata?.display_name as string | undefined) ||
        (user.email?.split('@')[0] ?? 'Student'),
    },
    profile: profileRes.data ?? null,
    attempts: attemptsRes.data ?? [],
    dailyQuests: questsRes.data ?? [],
    learningProgress: progressRes.data ?? [],
  });
}

export async function PATCH(req: NextRequest) {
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

  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (typeof body.year === 'string' && body.year.trim()) patch.year = body.year.trim().slice(0, 32);
  if (typeof body.semester === 'string' && body.semester.trim()) {
    patch.semester = body.semester.trim().slice(0, 64);
  }
  if (typeof body.subjectId === 'string' && body.subjectId.trim()) {
    patch.subject_id = body.subjectId.trim().slice(0, 64);
  }
  if (
    body.timingPreference === 'standard' ||
    body.timingPreference === 'extended' ||
    body.timingPreference === 'untimed'
  ) {
    patch.timing_mode = body.timingPreference;
  }
  if (typeof body.completedOnboarding === 'boolean') {
    patch.completed_onboarding = body.completedOnboarding;
  }
  if (typeof body.aiConsentAccepted === 'boolean') {
    patch.ai_consent_accepted = body.aiConsentAccepted;
  }
  if (Array.isArray(body.formatPreferences)) {
    const allowed = new Set(['text', 'visual', 'flashcards', 'audio', 'video', 'no-preference']);
    const clean = body.formatPreferences.filter(
      (f): f is string => typeof f === 'string' && allowed.has(f)
    );
    patch.preferences = { formatPreferences: clean.length > 0 ? clean : ['no-preference'] };
  }
  if (typeof body.learningProfile === 'object' && body.learningProfile !== null && !Array.isArray(body.learningProfile)) {
    const lp = body.learningProfile as Record<string, unknown>;
    const validGoals = new Set(['understand-ml', 'strengthen-math', 'understand-implementation']);
    const validFormats = new Set(['worked-examples', 'visual', 'video', 'text']);
    const validStatus = new Set(['not_started', 'in_progress', 'partial', 'completed', 'skipped']);
    patch.learning_profile = {
      goals: Array.isArray(lp.goals) ? lp.goals.filter((g): g is string => typeof g === 'string' && validGoals.has(g)).slice(0, 5) : [],
      formatPreferences: Array.isArray(lp.formatPreferences)
        ? lp.formatPreferences.filter((f): f is string => typeof f === 'string' && validFormats.has(f)).slice(0, 6)
        : [],
      initialStatus: typeof lp.initialStatus === 'string' && validStatus.has(lp.initialStatus) ? lp.initialStatus : 'not_started',
      version: 1,
    };
  }
  if (Array.isArray(body.savedResourceIds)) {
    patch.saved_resource_ids = body.savedResourceIds
      .filter((id): id is string => typeof id === 'string' && id.trim().length > 0 && id.length <= 64)
      .slice(0, 100);
  }

  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: user.id, ...patch }, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json(
      { error: { code: 'PROFILE_UPDATE_FAILED', message: 'Could not update profile.' } },
      { status: 500 }
    );
  }

  return NextResponse.json({ profile: data });
}
