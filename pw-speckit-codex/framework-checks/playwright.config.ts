import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: __dirname,
  testMatch: '*.spec.ts',
  workers: 2,
  reporter: 'list',
  outputDir: '../test-results/framework',
  timeout: 30000,
});
