import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

/**
 * Server-side Supabase client.
 *
 * Uses the service-role key, so it bypasses Row Level Security — this client
 * must NEVER be exposed to the Flutter app. All DB access goes through the
 * trusted backend. We disable session persistence since there is no end-user
 * auth session on the server.
 */
export const supabase = createClient(
  env.supabase.url,
  env.supabase.serviceRoleKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);
