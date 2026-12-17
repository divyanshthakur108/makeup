import mongoose from 'mongoose';
import { env } from './env.js';

/** Name of the database in a MongoDB connection string. */
export const dbNameFromUri = (uri: string) => new URL(uri).pathname.replace(/^\//, '').split('?')[0] ?? '';

export async function connectDB(): Promise<boolean> {
  // Safety net: automated tests may only ever touch a database whose name ends in "_test".
  if (env.NODE_ENV === 'test' && !dbNameFromUri(env.MONGODB_URI).endsWith('_test')) {
    throw new Error('Refusing to run tests against a database whose name does not end in "_test".');
  }
  try {
    await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 4000 });
    if (env.NODE_ENV !== 'test') console.log('MongoDB connected');
    return true;
  } catch (err) {
    if (env.ALLOW_START_WITHOUT_DB && env.NODE_ENV === 'development') {
      console.warn('MongoDB unavailable - continuing without database (ALLOW_START_WITHOUT_DB=true)');
      return false;
    }
    throw err;
  }
}

const STATES: Record<number, string> = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
export const dbState = () => STATES[mongoose.connection.readyState] ?? 'unknown';
