/**
 * Vercel entrypoint (serverless). Local development and `npm start` still use server.ts, which calls listen().
 * Vercel keeps the module warm between requests, so the MongoDB connection is opened once and reused.
 */
import express from 'express';
import { connectDB } from './config/db.js';
import { app } from './app.js';

let ready: Promise<boolean> | undefined;

const handler = express();
handler.use(async (_req, res, next) => {
  try {
    ready ??= connectDB();
    await ready;
    next();
  } catch (err) {
    ready = undefined; // retry on the next request instead of caching the failure
    console.error('Database connection failed:', err instanceof Error ? err.message : err);
    res.status(503).json({ success: false, message: 'Service temporarily unavailable' });
  }
});
handler.use(app);

export default handler;
