import 'dotenv/config';
import express from 'express';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleAsk } from './netlify/functions/ask.mts';
import { MAX_QUESTION_REQUEST_BYTES } from './shared/studyPhoto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const serveAsk: RequestHandler = async (req, res) => {
  const request = new Request('http://localhost/api/ask', {
    method: req.method,
    body: req.method === 'POST' ? req.body : undefined,
  });
  const response = await handleAsk(request, () => process.env.GEMINI_API_KEY);
  res.status(response.status).set(Object.fromEntries(response.headers)).send(await response.text());
};

const handleBodyError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error.status === 413) {
    res.status(413).json({ error: 'The question request is too large.' });
    return;
  }
  res.status(400).json({ error: 'Could not read the question request.' });
};

async function startServer() {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.all('/api/ask', express.text({ limit: MAX_QUESTION_REQUEST_BYTES, type: 'application/json' }), serveAsk, handleBodyError);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Goodnews Study Helper server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
