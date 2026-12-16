import fs from 'node:fs';
import mongoose from 'mongoose';
import { TEST_UPLOAD_DIR, TEST_URI } from './testEnv.js';

const uri = TEST_URI;
const dbName = new URL(uri).pathname.replace(/^\//, '');

async function wipe() {
  if (!dbName.endsWith('_test')) throw new Error(`Refusing to wipe "${dbName}": test databases must end in _test`);
  const conn = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 4000 }).asPromise();
  await conn.dropDatabase();
  await conn.close();
}

export async function setup() {
  await wipe();
}
export async function teardown() {
  await wipe();
  fs.rmSync(TEST_UPLOAD_DIR, { recursive: true, force: true });
}
