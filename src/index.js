import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`🌍  OUDAD AI backend listening on http://localhost:${env.port}`);
  console.log(`    Provider: ${env.ai.provider}  |  Model: ${env.ai.model}`);
  console.log(`    Chat endpoint: POST /api/chat`);
});

// Graceful shutdown.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    console.log(`\n${signal} received — shutting down gracefully.`);
    server.close(() => process.exit(0));
  });
}
