import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createAnthropic } from '@ai-sdk/anthropic';
import { env } from '../config/env.js';

/**
 * Builds the language model for the Vercel AI SDK based on AI_PROVIDER.
 *
 * Each provider instance takes its key from AI_PROVIDER_API_KEY, so the env
 * contract stays the same no matter which provider you run. Switching is a
 * one-line change in `.env` (AI_PROVIDER=google|anthropic|openai) — the rest
 * of the app (streamText, SSE, persistence) is provider-agnostic.
 *
 * Note: `openai` requires `npm i @ai-sdk/openai` and uncommenting below.
 */
function buildChatModel() {
  const { provider, apiKey, model } = env.ai;

  switch (provider) {
    case 'google': {
      const google = createGoogleGenerativeAI({ apiKey });
      return google(model);
    }
    case 'anthropic': {
      const anthropic = createAnthropic({ apiKey });
      return anthropic(model);
    }
    // case 'openai': {
    //   const { createOpenAI } = await import('@ai-sdk/openai');
    //   const openai = createOpenAI({ apiKey });
    //   return openai(model);
    // }
    default:
      throw new Error(
        `Unsupported AI_PROVIDER "${provider}". Use one of: google, anthropic` +
          ` (or add openai). See src/services/ai.service.js.`
      );
  }
}

/** The configured chat model used for all completions. */
export const chatModel = buildChatModel();
