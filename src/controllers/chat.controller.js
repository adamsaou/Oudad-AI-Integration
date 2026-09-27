import { streamText } from 'ai';
import { chatModel } from '../services/ai.service.js';
import { SYSTEM_PROMPT } from '../prompts/systemPrompt.js';
import { saveMessage } from '../services/chat.service.js';

/**
 * POST /api/chat
 *
 * Body: { messages: [{ role, content }], sessionId: string }
 *
 * Streams the assistant's reply to the client as Server-Sent Events (SSE):
 *   data: {"type":"chunk","content":"..."}\n\n   (repeated per token delta)
 *   data: {"type":"done"}\n\n
 *   data: [DONE]\n\n
 *
 * Side effects:
 *   - persists the latest user message immediately (best-effort)
 *   - persists the full assistant reply in streamText's onFinish hook
 */
export async function handleChat(req, res) {
  const { messages, sessionId } = req.body ?? {};

  // ── Validate input (respond with normal JSON before we open the stream) ──
  if (!sessionId || typeof sessionId !== 'string') {
    return res.status(400).json({ error: 'sessionId is required and must be a string.' });
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages is required and must be a non-empty array.' });
  }
  const malformed = messages.some(
    (m) => !m || typeof m.content !== 'string' || !['user', 'assistant', 'system'].includes(m.role)
  );
  if (malformed) {
    return res.status(400).json({ error: 'Each message must be { role: user|assistant|system, content: string }.' });
  }

  // ── Persist the newest user turn (fire-and-forget; never blocks the stream) ──
  const latest = messages[messages.length - 1];
  if (latest?.role === 'user') {
    saveMessage({ sessionId, role: 'user', content: latest.content }).catch((err) =>
      console.error('[chat.controller] user-message persist error:', err)
    );
  }

  // ── Open the SSE stream ──
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  // Disable proxy buffering (nginx) so chunks reach the client instantly.
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  // Abort the upstream LLM call only if the client genuinely disconnects
  // mid-stream. We listen on `res`, NOT `req`: after express.json() reads the
  // (small, fully-buffered) request body, `req`'s 'close' fires immediately —
  // which would abort the stream before a single token is produced. Guarding
  // on `writableEnded` means our own res.end() never counts as a disconnect.
  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) abortController.abort();
  });

  try {
    // The AI SDK does NOT throw stream errors into the for-await loop by
    // default — it delivers them to onError. Capture it so we can surface a
    // real error to the client instead of an empty, silent stream.
    let streamError = null;

    const result = streamText({
      model: chatModel,
      system: SYSTEM_PROMPT,
      messages,
      temperature: 0.7,
      maxOutputTokens: 1024,
      abortSignal: abortController.signal,
      onError: ({ error }) => {
        streamError = error;
        console.error('[chat.controller] LLM stream error:', error);
      },
      // Persist the completed assistant reply once streaming finishes.
      onFinish: async ({ text }) => {
        if (!text) return;
        await saveMessage({ sessionId, role: 'assistant', content: text }).catch((err) =>
          console.error('[chat.controller] assistant-message persist error:', err)
        );
      },
    });

    // Relay each token delta to the client as it arrives.
    for await (const delta of result.textStream) {
      res.write(`data: ${JSON.stringify({ type: 'chunk', content: delta })}\n\n`);
    }

    if (streamError) {
      // The provider failed mid-stream (bad key, quota, etc.).
      const message =
        streamError?.responseBody || streamError?.message || 'The AI provider returned an error.';
      res.write(`data: ${JSON.stringify({ type: 'error', message })}\n\n`);
      res.end();
      return;
    }

    // Signal completion (both a structured event and the SSE [DONE] sentinel).
    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    // Client aborts are expected and not real errors.
    if (abortController.signal.aborted) {
      return res.end();
    }
    console.error('[chat.controller] streaming error:', err);

    if (!res.headersSent) {
      return res.status(500).json({ error: 'Failed to generate a response.' });
    }
    // Headers already flushed — surface the error inside the SSE stream.
    res.write(`data: ${JSON.stringify({ type: 'error', message: 'Stream interrupted.' })}\n\n`);
    res.end();
  }
}
