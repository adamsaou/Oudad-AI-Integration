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

export const env = {
  port: Number(process.env.PORT) || 3000,

  ai: {
    apiKey: required('AI_PROVIDER_API_KEY'),
    // Default to Claude Sonnet 4.6: strong Arabic/Darija + fast streaming.
    model: process.env.AI_MODEL || 'claude-sonnet-4-6',
  },

  supabase: {
    url: required('SUPABASE_URL'),
    serviceRoleKey: required('SUPABASE_SERVICE_ROLE_KEY'),
  },
};
