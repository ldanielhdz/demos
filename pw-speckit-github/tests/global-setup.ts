import type { FullConfig } from '@playwright/test';

const MAX_WORKERS = 2;

export default async function globalSetup(config: FullConfig): Promise<void> {
  if (config.workers > MAX_WORKERS) {
    throw new Error(`Playwright is limited to ${MAX_WORKERS} workers for this Saleor environment.`);
  }
}
