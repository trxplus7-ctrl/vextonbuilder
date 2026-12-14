import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateWebApp, getConfiguredModel, modifyWebApp } from './server/aiService.ts';
import type { ChatMessage, LanguageCode, ProjectFile } from './src/types/project.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Sliding-window in-memory rate limiter for /api/ai/*
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 25;
const rateBuckets = new Map<string, number[]>();

function checkRateLimit(req: express.Request, res: express.Response, next: express.NextFunction) {
  const clientIp =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    'unknown';

  const now = Date.now();
  const timestamps = (rateBuckets.get(clientIp) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    const oldest = timestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    res.status(429).json({
      error: 'Too many AI requests. Please wait before trying again.',
      retryAfterSeconds,
    });
    return;
  }
  timestamps.push(now);
  rateBuckets.set(clientIp, timestamps);
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: getConfiguredModel(),
    });
  });

  app.post('/api/ai/generate', checkRateLimit, async (req, res) => {
    try {
      const body = req.body as {
        prompt?: unknown;
        language?: unknown;
        projectName?: unknown;
        model?: unknown;
      };

      if (typeof body.prompt !== 'string' || body.prompt.trim().length < 2) {
        res.status(400).json({ error: 'Prompt must be a non-empty description.' });
        return;
      }
      if (body.prompt.length > 4000) {
        res.status(400).json({ error: 'Prompt is too long (max 4000 characters).' });
        return;
      }

      const language: LanguageCode = body.language === 'en' ? 'en' : 'ru';
      const projectName = typeof body.projectName === 'string' ? body.projectName.trim().slice(0, 100) : undefined;
      const model = typeof body.model === 'string' ? body.model.trim() : undefined;

      const result = await generateWebApp({
        prompt: body.prompt.trim(),
        language,
        projectName,
        model,
      });

      res.json(result);
    } catch (err) {
      const status = (err as { statusCode?: number })?.statusCode || 500;
      const message = err instanceof Error ? err.message : 'Failed to generate WebApp.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/modify', checkRateLimit, async (req, res) => {
    try {
      const body = req.body as {
        instruction?: unknown;
        currentFiles?: unknown;
        chatHistory?: unknown;
        projectName?: unknown;
        language?: unknown;
        model?: unknown;
      };

      if (typeof body.instruction !== 'string' || body.instruction.trim().length < 2) {
        res.status(400).json({ error: 'Modification instruction must not be empty.' });
        return;
      }
      if (body.instruction.length > 4000) {
        res.status(400).json({ error: 'Instruction is too long (max 4000 characters).' });
        return;
      }
      if (!Array.isArray(body.currentFiles) || body.currentFiles.length === 0) {
        res.status(400).json({ error: 'Current project files are required for modification.' });
        return;
      }

      const currentFiles = body.currentFiles as ProjectFile[];
      const chatHistory = Array.isArray(body.chatHistory) ? (body.chatHistory as ChatMessage[]) : [];
      const language: LanguageCode = body.language === 'en' ? 'en' : 'ru';
      const projectName =
        typeof body.projectName === 'string' && body.projectName.trim()
          ? body.projectName.trim().slice(0, 120)
          : 'Vexton WebApp';
      const model = typeof body.model === 'string' ? body.model.trim() : undefined;

      const result = await modifyWebApp({
        instruction: body.instruction.trim(),
        currentFiles,
        chatHistory,
        projectName,
        language,
        model,
      });

      res.json(result);
    } catch (err) {
      const status = (err as { statusCode?: number })?.statusCode || 500;
      const message = err instanceof Error ? err.message : 'Failed to modify WebApp.';
      res.status(status).json({ error: message });
    }
  });

  if (IS_PRODUCTION) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VEXTON BUILDER server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
