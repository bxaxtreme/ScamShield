import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { rateLimitAnalyze, validateImageUpload } from './server/middleware/rateLimit.ts';
import { runScamShieldPipeline } from './server/pipeline/analyzer.ts';
import type { LanguagePreference } from './src/types/scamshield.ts';

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers & CORS allowlist for static frontend hosts
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

    const origin = req.headers.origin;
    if (origin) {
      const customOrigin = process.env.ALLOWED_ORIGIN?.trim();
      const isAllowed =
        /^https:\/\/[a-z0-9-]+\.github\.io$/i.test(origin) ||
        /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin) ||
        /^https:\/\/[a-z0-9-]+\.netlify\.app$/i.test(origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ||
        (Boolean(customOrigin) && origin === customOrigin);

      if (isAllowed) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      }
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  });

  // 8MB JSON limit allows base64-encoded 5MB screenshots safely
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'ScamShield',
      storageMode: 'ephemeral-in-memory',
      geminiConfigured:
        Boolean(process.env.GEMINI_API_KEY) &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
    });
  });

  app.post('/api/analyze', rateLimitAnalyze, async (req, res) => {
    try {
      const body = req.body as {
        text?: unknown;
        url?: unknown;
        imageBase64?: unknown;
        imageMimeType?: unknown;
        language?: unknown;
        redactPii?: unknown;
      };

      const text = typeof body.text === 'string' ? body.text.slice(0, 12000) : '';
      const url = typeof body.url === 'string' ? body.url.slice(0, 2000) : '';
      const language: LanguagePreference =
        body.language === 'en' || body.language === 'hi' ? body.language : 'auto';
      const redactPii = body.redactPii !== false;

      let cleanBase64: string | undefined;
      let normalizedMime: string | undefined;

      if (typeof body.imageBase64 === 'string' && body.imageBase64.trim().length > 0) {
        const mime =
          typeof body.imageMimeType === 'string' ? body.imageMimeType : 'image/png';
        const validation = validateImageUpload(body.imageBase64, mime);
        if (!validation.valid) {
          res.status(400).json({ error: validation.error });
          return;
        }
        cleanBase64 = validation.cleanBase64;
        normalizedMime = validation.normalizedMime;
      }

      if (!text.trim() && !url.trim() && !cleanBase64) {
        res.status(400).json({
          error: 'Please paste a message, paste a link, or upload a screenshot first.',
        });
        return;
      }

      const result = await runScamShieldPipeline({
        text,
        url,
        imageBase64: cleanBase64,
        imageMimeType: normalizedMime,
        language,
        redactPii,
      });

      res.json(result);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not complete the safety check right now. Please try again.';

      const status =
        message.includes('API_KEY') || message.includes('GEMINI_API_KEY')
          ? 503
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;

      res.status(status).json({ error: message });
    }
  });

  // Ensure unknown /api/* endpoints always return JSON, never empty or HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Global Express JSON error handler (prevents empty response on oversized/malformed JSON)
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unexpected server error while processing your request.';
      res.status(400).json({ error: msg });
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScamShield server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ScamShield server:', err);
  process.exit(1);
});
