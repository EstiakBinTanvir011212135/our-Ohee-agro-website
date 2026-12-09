import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { executeGeminiChatWithFallback } from './src/server/geminiChatHandler.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.K_SERVICE);

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/gemini/chat', async (req, res) => {
    const {
      systemInstruction = '',
      prompt = '',
      history = [],
      primaryModel,
      fallbackModel,
    } = req.body ?? {};

    const result = await executeGeminiChatWithFallback({
      apiKey: process.env.GEMINI_API_KEY,
      systemInstruction: String(systemInstruction),
      prompt: String(prompt),
      history: Array.isArray(history) ? history : [],
      primaryModel,
      fallbackModel,
    });

    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        errorCode: result.errorCode,
        missingApiKey: Boolean(result.missingApiKey),
        message: result.message,
      });
      return;
    }

    res.json(result);
  });

  if (!isProduction) {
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
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ohee Agro server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Ohee Agro server:', err);
  process.exit(1);
});
