import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import express from 'express';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const game = require('./api/game.js');

const app = express();
const port = Number(process.env.PORT) || 3000;
const host = '0.0.0.0';
const distDir = path.join(__dirname, 'dist');
const isProd = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

app.post('/api/game', (req: express.Request, res: express.Response, next: express.NextFunction) => {
  Promise.resolve(game(req, res)).catch(next);
});

async function start() {
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    if (!fs.existsSync(path.join(distDir, 'index.html'))) {
      throw new Error('Missing dist/index.html — run npm run build first.');
    }
    app.use(express.static(distDir));
    app.use((req, res) => {
      if (req.method === 'GET' || req.method === 'HEAD') {
        return res.sendFile(path.join(distDir, 'index.html'));
      }
      return res.status(404).end();
    });
  }

  app.listen(port, host, () => {
    console.log(`Anime Krillion listening on http://${host}:${port}`);
  });
}

start();
