import { defineConfig } from '@playwright/test';
import './support/settings';
import { outputDir } from './support/run';

import { validateNetwork } from './fixtures/network';
import { browsers } from './support/catalog';
const profile = process.env.SALEOR_NETWORK ?? 'normal';
const args = process.argv.slice(3);
const projects = args.flatMap((arg, i) =>
  arg === '--project' ? [args[i + 1]] : arg.startsWith('--project=') ? [arg.slice(10)] : [],
);
if (!process.env.TEST_WORKER_INDEX) validateNetwork(projects.length ? projects : browsers, profile);
export default defineConfig({
  testDir: './tests/user',
  fullyParallel: true,
  workers: 2,
  forbidOnly: true,
  retries: 0,
  timeout: profile === '3g' ? 180000 : 60000,
  expect: { timeout: profile === '3g' ? 60000 : 12000 },
  outputDir,
  reporter: [['./reporters/certification.ts']],
  use: {
    actionTimeout: 15000,
    navigationTimeout: 30000,
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'edge', use: { browserName: 'chromium', channel: 'msedge' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
});
