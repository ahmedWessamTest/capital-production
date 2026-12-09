import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDistFolder = dirname(fileURLToPath(import.meta.url));
const browserDistFolder = resolve(serverDistFolder, '../browser');

const app = express();
app.disable('x-powered-by');

const extraAllowedHosts = (process.env['ALLOWED_HOSTS'] || '')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean);

const angularApp = new AngularNodeAppEngine({
  allowedHosts: [
    'localhost',
    '127.0.0.1',
    'cairohere.com',
    '*.cairohere.com',
    '*.mshmohm.com',
    '*.vercel.app',
    ...extraAllowedHosts,
  ],
});

const isProd = process.env['NODE_ENV'] === 'production';
if (!isProd) {
  app.use((req, _res, next) => {
    const safePath = req.path.replace(/[\r\n]/g, '');
    console.log(`Request: ${req.method} ${safePath}`);
    next();
  });
}

app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    immutable: true,
    index: false,
    redirect: false,
    etag: true,
  })
);

app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => {
      if (response) {
        res.setHeader('X-Render-Mode', 'SSR');
        return writeResponseToNodeResponse(response, res);
      }
      return next();
    })
    .catch((err) => {
      console.error('SSR Error:', err);
      const csrIndex = resolve(browserDistFolder, 'index.csr.html');
      if (existsSync(csrIndex)) {
        res.sendFile(csrIndex, (sendErr) => {
          if (sendErr) {
            next(err);
          }
        });
        return;
      }
      next(err);
    });
});

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error('Global Error Handler:', err);
    res.status(500).send('Internal Server Error');
  }
);

if (isMainModule(import.meta.url)) {
  const port = process.env['PORT'] || 4200;
  app.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
export default reqHandler;
