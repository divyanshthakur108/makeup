import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB(): Promise<boolean> {
  try {
    await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 4000 });
    console.log('MongoDB connected');
    return true;
  } catch (err) {
    if (env.ALLOW_START_WITHOUT_DB && env.NODE_ENV !== 'production') {
      console.warn('MongoDB unavailable - continuing without database (ALLOW_START_WITHOUT_DB=true)');
      return false;
    }
    throw err;
  }
}

const STATES: Record<number, string> = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
export const dbState = () => STATES[mongoose.connection.readyState] ?? 'unknown';
