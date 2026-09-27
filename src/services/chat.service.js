import { supabase } from '../config/supabase.js';

/**
 * Persist a single chat message to the `chat_messages` table.
 *
 * Errors are logged but NOT thrown: history persistence is best-effort and
 * must never break the live streaming experience for the user. Returns the
 * inserted row id on success, or null on failure.
 *
 * @param {{ sessionId: string, role: 'user'|'assistant'|'system', content: string }} msg
 * @returns {Promise<string|null>}
 */
export async function saveMessage({ sessionId, role, content }) {
  if (!supabase) return null; // persistence disabled (no Supabase configured)
  if (!content || !content.trim()) return null;

  const { data, error } = await supabase
    .from('chat_messages')
    .insert({ session_id: sessionId, role, content })
    .select('id')
    .single();

  if (error) {
    console.error(`[chat.service] Failed to persist "${role}" message:`, error.message);
    return null;
  }
  return data?.id ?? null;
}

/**
 * Fetch the chat history for a session, oldest first.
 * Handy for debugging and for future "resume conversation" features.
 *
 * @param {string} sessionId
 * @param {number} [limit=50]
 */
export async function getHistory(sessionId, limit = 50) {
  if (!supabase) return []; // persistence disabled (no Supabase configured)

  const { data, error } = await supabase
    .from('chat_messages')
    .select('role, content, created_at')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error) {
    console.error('[chat.service] Failed to load history:', error.message);
    return [];
  }
  return data ?? [];
}
