import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { getSupabaseConfig } from '@/lib/supabase/config';

export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const config = getSupabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Component read-only cookie context; middleware handles refresh
        }
      },
    },
  });
}

/**
 * Verifies the authenticated Supabase user server-side via auth.getUser().
 * Never trusts browser-supplied student IDs or unverified session claims.
 */
export async function getVerifiedServerUser(): Promise<{
  supabase: SupabaseClient | null;
  user: User | null;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { supabase: null, user: null };

  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    return { supabase, user: null };
  }
  return { supabase, user: data.user };
}
