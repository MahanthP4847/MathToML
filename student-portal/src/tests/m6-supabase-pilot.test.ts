import { describe, expect, it } from 'vitest';
import { getSupabaseConfig, isSupabaseConfigured } from '@/lib/supabase/config';
import { GET as getProfile } from '@/app/api/profile/route';
import { POST as createAttempt } from '@/app/api/attempts/route';
import { GET as getTodayQuest } from '@/app/api/quest/today/route';
import { NextRequest } from 'next/server';

describe('Supabase Online Pilot Configuration & API Guards', () => {
  it('detects unconfigured Supabase cleanly in local supervised mode', () => {
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const prevAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    try {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      expect(getSupabaseConfig()).toBeNull();
      expect(isSupabaseConfigured()).toBe(false);
    } finally {
      if (prevUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
      if (prevKey !== undefined) process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = prevKey;
      if (prevAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevAnon;
    }
  });

  it('returns 503 SUPABASE_NOT_CONFIGURED on cloud routes when running in local mode', async () => {
    const profileRes = await getProfile();
    expect(profileRes.status).toBe(503);
    const profileJson = await profileRes.json();
    expect(profileJson.error.code).toBe('SUPABASE_NOT_CONFIGURED');

    const attemptRes = await createAttempt(
      new NextRequest('http://localhost:3000/api/attempts', {
        method: 'POST',
        body: JSON.stringify({ topicId: 'gradient-descent', kind: 'quiz1' }),
      })
    );
    expect(attemptRes.status).toBe(503);

    const questRes = await getTodayQuest();
    expect(questRes.status).toBe(503);
  });
});
