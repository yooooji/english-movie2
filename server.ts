import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import storyboardHandler from './api/storyboard.ts';
import regenerateBeatHandler from './api/storyboard/regenerate-beat.ts';
import ttsBeatHandler from './api/tts/beat.ts';
import quizHandler from './api/quiz.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

app.all('/api/storyboard', (req: Request, res: Response) =>
  storyboardHandler(req, res)
);
app.all('/api/storyboard/regenerate-beat', (req: Request, res: Response) =>
  regenerateBeatHandler(req, res)
);
app.all('/api/tts/beat', (req: Request, res: Response) =>
  ttsBeatHandler(req, res)
);
app.all('/api/quiz', (req: Request, res: Response) => quizHandler(req, res));

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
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
    console.log(`My30sCut server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
