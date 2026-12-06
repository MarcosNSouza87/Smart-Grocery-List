import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    testTimeout: 10000,
    // All files share one SQLite database; parallel writers make it return "busy"
    fileParallelism: false,
  },
});