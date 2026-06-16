-- ─────────────────────────────────────────────────────────────
--  OUDAD AI — Chat history schema (PostgreSQL / Supabase)
--  Run this in the Supabase SQL editor (or psql) to provision
--  the table the backend writes to.
-- ─────────────────────────────────────────────────────────────

CREATE TABLE chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_session_id ON chat_messages(session_id);

-- ── Notes ──────────────────────────────────────────────────────
-- The backend connects with the SUPABASE_SERVICE_ROLE_KEY, which
-- bypasses Row Level Security. If you later expose this table to
-- the Flutter client directly (anon key), enable RLS and add
-- per-session policies, e.g.:
--
--   ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
--
-- For the MVP, all reads/writes go through the trusted backend,
-- so RLS is intentionally left disabled here.
