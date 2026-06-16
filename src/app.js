import express from 'express';
import cors from 'cors';
import chatRoutes from './routes/chat.routes.js';

/**
 * Builds and configures the Express application.
 * Kept separate from the server bootstrap (index.js) so it can be imported
 * for tests without binding a port.
 */
export function createApp() {
  const app = express();

  // Allow the Flutter app (and local tools) to call the API cross-origin.
  app.use(cors());

  // Parse JSON request bodies.
  app.use(express.json({ limit: '1mb' }));

  // Lightweight health check (useful for uptime probes / load balancers).
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'oudad-ai', time: new Date().toISOString() });
  });

  // API routes.
  app.use('/api', chatRoutes);

  // 404 fallback.
  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  // Centralized error handler (catches sync throws + next(err)).
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error('[app] Unhandled error:', err);
    if (res.headersSent) return;
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
