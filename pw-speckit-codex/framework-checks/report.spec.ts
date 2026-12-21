import { test, expect } from '@playwright/test';
import { summarize } from '../reporters/certification';

test('failed first attempt is preserved after a passing retry', () => {
  const key = 'chromium/CM-01';
  const good = { key, outcome: 'passed', cleanup: 'passed', evidence: true };
  expect(summarize([key], [good]).verdict).toBe('selection passed');
  const recovered = summarize([key], [{ ...good, outcome: 'failed' }, good]);
  expect(recovered.intermittent).toEqual([key]);
  expect(recovered.verdict).toBe('failed');
  expect(summarize([key, 'edge/CM-01'], [good]).missing).toEqual(['edge/CM-01']);
  for (const change of [
    { cleanup: 'failed' },
    { outcome: 'blocked' },
    { outcome: 'skipped' },
    { evidence: false },
  ]) {
    expect(summarize([key], [{ ...good, ...change }]).verdict).toBe('failed');
  }
  expect(summarize([], []).verdict).toBe('failed');
});

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

test('CLI preserves first failure and sanitized evidence even when a retry succeeds', async ({}, info) => {
  const dir = info.outputPath();
  const cli = resolve('node_modules/@playwright/test/cli.js');
  const modulePath = (p: string) => JSON.stringify(resolve(p).replaceAll('\\', '/'));
  writeFileSync(
    info.outputPath('playwright.config.ts'),
    `
    export default {
      outputDir: 'private', projects: [{name:'chromium'}],
      retries:1, reporter:[[ ${modulePath('reporters/certification.ts')} ]]
    };
  `,
  );
  writeFileSync(
    info.outputPath('offline.spec.ts'),
    `
    import { test } from ${modulePath('node_modules/@playwright/test')};
    import { Evidence } from ${modulePath('fixtures/evidence.ts')};
    import { reportDir } from ${modulePath('support/run.ts')};
    import { readFileSync } from 'node:fs';
    for (let i = 2; i <= 8; i++) test('CM-0' + i + ' synthetic selection', () => {});
    test('US-01 synthetic access', () => {});
    test('CM-01 synthetic retry', {tag:['@acceptance','@regression']}, async ({}, info) => {
      if (info.retry) {
        const partial = JSON.parse(readFileSync(reportDir + '/report.json', 'utf8'));
        if (partial.coverage !== 'incomplete' || partial.attempts[0].outcome !== 'failed'
          || partial.end !== null) throw new Error('First failure not persisted');
      }
      const e = new Evidence(info);
      e.record('admission','passed');
      e.record('create',info.retry ? 'passed':'failed');
      e.record('cleanup','passed');
      e.record('release','passed');
      if (!info.retry) throw new Error('synthetic-private-token');
    });
  `,
  );
  const options = {
    cwd: dir,
    encoding: 'utf8' as const,
    timeout: 18000,
    env: {
      ...process.env,
      SALEOR_NETWORK: 'normal',
      SALEOR_INTERNAL_RUN: '',
      TEST_WORKER_INDEX: '',
      TEST_PARALLEL_INDEX: '',
    },
  };
  const listing = spawnSync(process.execPath, [cli, 'test', '--list', '--grep', 'CM-0[1-8]'], options);
  expect(listing.status, listing.stderr).toBe(0);
  expect(listing.stdout).toContain('Total: 8 tests');
  expect(listing.stdout).not.toContain('US-01');
  const execution = spawnSync(
    process.execPath,
    [cli, 'test', '--workers=1', '--project=chromium', '--grep', 'CM-01'],
    options,
  );
  expect(execution.status, execution.stderr).toBe(1);
  const location = execution.stdout.trim().split('failed ').at(-1)!.trim();
  expect(location, execution.stdout + execution.stderr).toContain('index.html');
  const html = readFileSync(location, 'utf8');
  const raw = readFileSync(location.replace(/index.html$/, 'report.json'), 'utf8');
  expect(html + raw).not.toContain('synthetic-private-token');
  expect(html).toContain('create failed');
  expect(html).toContain('Submit the customer creation form');
  expect(html).toContain('First failure');
  expect(html).toContain('Review attempts');
  expect(html).toContain('chromium/CM-01');
  expect(html).toContain('attempt 2');
  expect(html).toContain('Intermittent');
  expect(html).toContain('Cleanup');
  expect(html).toContain('report.json');
  const report = JSON.parse(raw);
  const latest = resolve(dir, 'playwright-report', 'index.html');
  expect(readFileSync(latest, 'utf8')).toBe(
    html.replace('href="report.json"', `href="${report.runId}/report.json"`),
  );
  const discovery = spawnSync(process.execPath, [cli, 'test', '--list'], options);
  expect(discovery.status).toBe(0);
  expect(readFileSync(latest, 'utf8')).toContain(report.runId);
  expect(report.command).toContain('--workers=1');
  expect(report.intermittent).toEqual(['chromium/CM-01']);
  expect(report.attempts.map((a: { outcome: string }) => a.outcome)).toEqual(['failed', 'passed']);
});
