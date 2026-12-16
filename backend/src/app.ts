import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { router } from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { apiLimiter, rejectOperatorKeys } from './middleware/security.js';
import { uploadRoot } from './storage/index.js';

export const app = express();

if (env.TRUST_PROXY) app.set('trust proxy', 1); // set when running behind a reverse proxy / load balancer
app.disable('x-powered-by');

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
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

app.use(notFound);
app.use(errorHandler);
