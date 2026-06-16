/**
 * test-stream.js — local smoke test for the /api/chat SSE endpoint.
 *
 * It POSTs a Moroccan Darija question and prints the streamed reply token by
 * token, validating that Server-Sent Events arrive incrementally (not as one
 * buffered blob at the end).
 *
 * Usage:
 *   1. Start the server:   npm run dev
 *   2. In another shell:   npm run test:stream
 *
 * Optional overrides:
 *   BASE_URL=http://localhost:3000 PROMPT="best riad in Fes?" node test-stream.js
 *
 * ── Equivalent raw curl (SSE) ──────────────────────────────────────────────
 *   curl -N -X POST http://localhost:3000/api/chat \
 *     -H "Content-Type: application/json" \
 *     -d '{"sessionId":"test-session-001","messages":[{"role":"user","content":"fayn nakol hsen tajin f Rabat?"}]}'
 *   (the -N / --no-buffer flag is what lets curl print chunks as they stream)
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const PROMPT = process.env.PROMPT || 'fayn nakol hsen tajin f Rabat?';
const SESSION_ID = process.env.SESSION_ID || `test-session-${Date.now()}`;

async function main() {
  console.log(`→ POST ${BASE_URL}/api/chat`);
  console.log(`  sessionId: ${SESSION_ID}`);
  console.log(`  user: "${PROMPT}"\n`);

  let response;
  try {
    response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: SESSION_ID,
        messages: [{ role: 'user', content: PROMPT }],
      }),
    });
  } catch (err) {
    console.error(`✖ Could not reach the server at ${BASE_URL}. Is it running? (npm run dev)`);
    console.error(`  ${err.message}`);
    process.exit(1);
  }

  if (!response.ok) {
    const body = await response.text();
    console.error(`✖ HTTP ${response.status}: ${body}`);
    process.exit(1);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/event-stream')) {
    console.error(`✖ Expected Content-Type "text/event-stream" but got "${contentType}".`);
    process.exit(1);
  }
  console.log('✓ SSE stream opened (Content-Type: text/event-stream)\n');
  console.log('─'.repeat(60));
  process.stdout.write('OUDAD AI: ');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  let chunks = 0;
  const startedAt = Date.now();
  let firstChunkAt = null;

  // SSE frames are separated by a blank line ("\n\n").
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? ''; // keep the trailing partial frame

    for (const frame of frames) {
      const line = frame.split('\n').find((l) => l.startsWith('data:'));
      if (!line) continue;
      const payload = line.slice('data:'.length).trim();

      if (payload === '[DONE]') continue;

      let event;
      try {
        event = JSON.parse(payload);
      } catch {
        continue; // ignore keep-alives / non-JSON frames
      }

      if (event.type === 'chunk') {
        if (firstChunkAt === null) firstChunkAt = Date.now();
        chunks += 1;
        full += event.content;
        process.stdout.write(event.content);
      } else if (event.type === 'error') {
        console.error(`\n✖ Stream error: ${event.message}`);
        process.exit(1);
      }
    }
  }

  const totalMs = Date.now() - startedAt;
  const ttfbMs = firstChunkAt ? firstChunkAt - startedAt : null;

  console.log('\n' + '─'.repeat(60));
  console.log(`✓ Stream complete`);
  console.log(`  chunks received : ${chunks}`);
  console.log(`  characters      : ${full.length}`);
  console.log(`  time to first   : ${ttfbMs !== null ? ttfbMs + ' ms' : 'n/a'}`);
  console.log(`  total time      : ${totalMs} ms`);

  if (chunks <= 1) {
    console.warn(`\n⚠ Only ${chunks} chunk(s) received — response may have been buffered rather than streamed.`);
    process.exit(2);
  }
}

main().catch((err) => {
  console.error('\n✖ Unexpected error:', err);
  process.exit(1);
});
