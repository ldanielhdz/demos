import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

// Config is evaluated in the coordinator and again in each Playwright worker.
const inherited = process.env.SALEOR_INTERNAL_RUN;
export const runId = inherited && /^[0-9a-f-]{36}$/.test(inherited) ? inherited : randomUUID();
process.env.SALEOR_INTERNAL_RUN = runId;
export const reportDir = resolve('playwright-report', runId);
export const outputDir = resolve('test-results', runId);

export function eventPath(id: string, retry: number) {
  if (!/^[\w-]+$/.test(id) || !Number.isSafeInteger(retry)) throw new Error('Invalid attempt');
  const directory = join(outputDir, 'events');
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  return join(directory, id + '-' + retry + '.jsonl');
}
