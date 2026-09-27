import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

/**
 * Server-side Supabase client (or `null` when Supabase is not configured).
 *
 * Uses the service-role key, so it bypasses Row Level Security — this client
 * must NEVER be exposed to the Flutter app. All DB access goes through the
 * trusted backend. We disable session persistence since there is no end-user
 * auth session on the server.
 *
 * If SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are absent we export `null` and
 * the chat service treats persistence as a no-op (handy for local AI testing).
 */
export const supabase = env.supabase.enabled
  ? createClient(env.supabase.url, env.supabase.serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

if (!env.supabase.enabled) {
  console.warn(
    '[supabase] Not configured — chat history persistence is DISABLED. ' +
      'Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to enable it.'
  );
}
