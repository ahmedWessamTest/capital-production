import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import compression from 'compression';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDistFolder = dirname(fileURLToPath(import.meta.url));
const browserDistFolder = resolve(serverDistFolder, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

app.use(compression());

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
    maxAge: '1y',      // تخزين طويل الأمد للملفات التي تحتوي على hash
    immutable: true,   // يخبر المتصفح أن الملف لن يتغير أبداً
    index: false,
    redirect: false,
    etag: true         // للتحقق من تحديث الملفات
  })
);

/**
 * 5. معالجة طلبات الـ SSR مع Cache بسيط (اختياري)
 */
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
      // في حالة الخطأ يفضل إرسال ملف index.html العادي (CSR) كبديل
      res.sendFile(resolve(browserDistFolder, 'index.html'));
    });
});

/**
 * 6. معالجة الأخطاء الشاملة
 */
app.use((err:any, _req:any, res:any, _next:any) => {
  console.error('Global Error Handler:', err);
  res.status(500).send('Internal Server Error');
});

const port = process.env['PORT'] || 3000;
app.listen(port, () => {
  console.log(`Node Express server listening on http://localhost:${port}`);
});

export const reqHandler = createNodeRequestHandler(app);