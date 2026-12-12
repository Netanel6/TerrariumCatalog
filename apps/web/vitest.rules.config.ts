import { defineConfig } from 'vitest/config';

// Security-rules tests run against the Firebase emulators (see test:rules).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/rules/**/*.test.ts'],
    testTimeout: 20000,
  },
});
