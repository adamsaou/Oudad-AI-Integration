import dotenv from 'dotenv';

dotenv.config();

/**
 * Reads a required env var, throwing a descriptive error if it is missing.
 * Fail-fast on boot beats a confusing runtime failure later.
 */
function required(name) {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new Error(
      `Missing required environment variable "${name}". ` +
        `Copy .env.example to .env and fill it in.`
    );
  }
  return value;
}

// Supabase is OPTIONAL: with no DB configured the server still streams chat
// replies — history persistence is simply skipped. This lets you test the AI
// with only an API key, and add the database later without code changes.
const supabaseUrl = process.env.SUPABASE_URL?.trim() || null;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null;

// Which LLM provider to use. Swap with a single env var — no code change.
const provider = (process.env.AI_PROVIDER || 'google').toLowerCase();

// Sensible default model per provider (override with AI_MODEL).
const DEFAULT_MODELS = {
  google: 'gemini-2.5-flash', // fast + free-tier friendly
  anthropic: 'claude-sonnet-4-6', // strongest Darija/Arabic
  openai: 'gpt-4o-mini',
};

export const env = {
  port: Number(process.env.PORT) || 3000,

  ai: {
    provider,
    apiKey: required('AI_PROVIDER_API_KEY'),
    model: process.env.AI_MODEL || DEFAULT_MODELS[provider] || DEFAULT_MODELS.google,
  },

  supabase: {
    url: supabaseUrl,
    serviceRoleKey: supabaseKey,
    enabled: Boolean(supabaseUrl && supabaseKey),
  },
};
