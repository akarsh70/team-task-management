import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { config } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './modules/auth/auth.routes.js';
import projectRoutes from './modules/projects/project.routes.js';

export function createApp() {
  const app = express();

  // Secure HTTP headers.
  app.use(helmet());

  // CORS for the SPA frontend.
  app.use(
    cors({
      origin: config.corsOrigins,
      credentials: true,
    })
  );

  // Body parsing with a sane size limit.
  app.use(express.json({ limit: '1mb' }));

  // Global rate limit (auth endpoints add a stricter limiter of their own).
  app.use(apiLimiter);

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/projects', projectRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
