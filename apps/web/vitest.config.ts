import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'server-only': fileURLToPath(
        new URL('./tests/support/server-only.ts', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx,mjs}'],
    // Security-rules tests need the Firebase emulators: see test:rules.
    exclude: ['**/node_modules/**', 'tests/rules/**'],
    setupFiles: ['./tests/support/setup.ts'],
    restoreMocks: true,
  },
});
