import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['lab/tmp-old2/**/*.test.ts'], environment: 'node', globals: true, testTimeout: 60000 } });
