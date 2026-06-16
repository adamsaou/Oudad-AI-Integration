import { createAnthropic } from '@ai-sdk/anthropic';
import { env } from '../config/env.js';

/**
 * Anthropic provider for the Vercel AI SDK.
 *
 * We create a custom instance so the API key comes from AI_PROVIDER_API_KEY
 * (rather than the SDK's default ANTHROPIC_API_KEY lookup). This keeps the
 * env contract provider-agnostic — swapping to @ai-sdk/openai or
 * @ai-sdk/google later only touches this file.
 */
const anthropic = createAnthropic({
  apiKey: env.ai.apiKey,
});

/** The configured Claude model used for all chat completions. */
export const chatModel = anthropic(env.ai.model);
