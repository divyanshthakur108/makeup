import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { router } from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { apiLimiter, rejectOperatorKeys } from './middleware/security.js';
import path from 'node:path';
import fs from 'node:fs';
import { uploadRoot } from './storage/index.js';

export const app = express();

if (env.TRUST_PROXY) app.set('trust proxy', 1); // set when running behind a reverse proxy / load balancer
app.disable('x-powered-by');

// Origin of the image bucket (when STORAGE_DRIVER=s3) so uploaded photos are allowed by the CSP.
const bucketOrigin = (() => { try { return env.S3_PUBLIC_URL ? new URL(env.S3_PUBLIC_URL).origin : ''; } catch { return ''; } })();
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"], // animation library sets inline styles
        imgSrc: ["'self'", 'data:', 'blob:', ...(bucketOrigin ? [bucketOrigin] : [])],
        fontSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: null, // would break plain-http local use
      },
    },
  }),
);
app.use(
  cors({
    origin: env.CLIENT_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  }),
);
app.use(express.json({ limit: '50kb' }));
if (env.NODE_ENV === 'development') app.use(morgan('dev'));

if (env.STORAGE_DRIVER === 'local') {
  app.use('/uploads', express.static(uploadRoot(), { maxAge: '30d', immutable: true, index: false, dotfiles: 'deny' }));
}
app.use('/api', apiLimiter, rejectOperatorKeys, router);

// Production: this server also serves the built React website, so one URL (and one port) covers site + API.
// Layout is the same for src (tsx) and dist (tsc): <repo>/backend/{src,dist}/app.* -> <repo>/frontend/dist
const webRoot = path.resolve(import.meta.dirname, '../../frontend/dist');
if (fs.existsSync(path.join(webRoot, 'index.html'))) {
  app.use(express.static(webRoot, { index: false, maxAge: '1h', setHeaders: (res, file) => { if (file.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); } }));
  // React Router pages (/booking, /admin ...): reloads and deep links get index.html. API and file URLs keep their 404.
  app.get(/^\/(?!api(\/|$)|uploads(\/|$))(?!.*\.[a-z0-9]+$).*/i, (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(webRoot, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);
