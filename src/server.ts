import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDistFolder = dirname(fileURLToPath(import.meta.url));
const browserDistFolder = resolve(serverDistFolder, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();


const isProd = process.env['NODE_ENV'] === 'production';
if (!isProd) {
  app.use((req, res, next) => {
    console.log(`Request: ${req.method} ${req.path}`);
    next();
  });
}
/**
 * 4. تحسين ملفات الـ Static
 */
app.use(
  '/',
  express.static(browserDistFolder, {
    maxAge: '1y',
    immutable: true,
    index: false,
    redirect: false,
    etag: true
  })
);

app.get('/**', (req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => {
      if (response) {
        // إضافة Header لتعريف أن الاستجابة من السيرفر
        res.setHeader('X-Render-Mode', 'SSR');
        return writeResponseToNodeResponse(response, res);
      }
      return next();
    })
    .catch((err) => {
      console.error('SSR Error:', err);
      // في حالة الخطأ يفضل إرسال ملف index.csr.html العادي (CSR) كبديل
      res.sendFile(resolve(browserDistFolder, 'index.csr.html'), (sendErr) => {
        if (sendErr) {
          next(err);
        }
      });
    });
});

/**
 * 6. معالجة الأخطاء الشاملة
 */
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Global Error Handler:', err);
  res.status(500).send('Internal Server Error');
});

if (isMainModule(import.meta.url)) {
  const port = process.env['PORT'] || 4200;
  app.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
export default reqHandler;