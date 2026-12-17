import { defineConfig } from 'vitest/config';
import { TEST_UPLOAD_DIR, TEST_URI } from './tests/testEnv.js';

/**
 * Tests run against their OWN database (name must end in "_test"; db.ts refuses anything else),
 * on the local MongoDB, and write uploads to a throwaway temp folder. Real data is never touched.
 * Override the server with TEST_MONGODB_URI (must still end in _test).
 */
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/globalSetup.ts'],
    fileParallelism: false,
    testTimeout: 20000,
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: TEST_URI,
      JWT_SECRET: 'test-only-secret-test-only-secret-test-only-secret',
      CLIENT_ORIGIN: 'http://localhost:5180',
      STORAGE_DRIVER: 'local',
      UPLOAD_DIR: TEST_UPLOAD_DIR,
      MAX_UPLOAD_MB: '1',
      API_RATE_LIMIT: '100000',
      AUTH_RATE_LIMIT: '100000',
      FORM_RATE_LIMIT: '100000',
      ALLOW_START_WITHOUT_DB: 'false',
    },
  },
});
