import os from 'node:os';
import path from 'node:path';

/** Single source for the isolated test database + upload dir (used by vitest.config.ts and globalSetup). */
export const TEST_URI = process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27017/monia_vitest_test';
export const TEST_UPLOAD_DIR = path.join(os.tmpdir(), 'monia-vitest-uploads');
