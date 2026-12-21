import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { acquire, recoverSlot } from '../fixtures/admission';

// Run the production module in a fresh Node process without Playwright's TS loader.
async function competingWorker(root: string) {
  const source = await readFile(join(__dirname, '../fixtures/admission.ts'), 'utf8');
  const worker = spawn(process.execPath, ['--input-type=module-typescript', '-', root], {
    windowsHide: true,
    env: { ...process.env, TEST_WORKER_INDEX: '7' },
  });
  worker.stdin.end(
    source +
      `
    const claim = await acquire(process.argv[2], 'other-run');
    process.stdout.write(String(claim.slot));
    setInterval(() => {}, 1000);
  `,
  );
  return worker;
}

test('two processes with excess workers wait for cleanup and reserve a crashed owner until recovery', async ({}, info) => {
  const root = info.outputPath('shared');
  await mkdir(root);
  const worker = await competingWorker(root);
  const exit = once(worker, 'exit');
  try {
    const slot = await Promise.race([
      once(worker.stdout, 'data').then(([line]) => Number(line)),
      exit.then(() => {
        throw Error('child admission failed: ' + worker.stderr.read());
      }),
    ]);
    const first = await acquire(root, 'local');
    expect(first.slot).not.toBe(slot);
    let admitted = false;
    const retry = acquire(root, 'local-retry', 5000).then((x) => {
      admitted = true;
      return x;
    });
    await new Promise((resolve) => setTimeout(resolve, 180));
    expect(admitted).toBe(false);
    worker.kill();
    await exit;
    await expect(acquire(root, 'override', 50)).rejects.toThrow(/timeout/);
    await first.release();
    const second = await retry;
    expect(second.slot).toBe(first.slot);
    const path = join(root, 'slot-' + slot, 'owner.json');
    const owner = JSON.parse(await readFile(path, 'utf8'));
    await (await recoverSlot(root, slot, owner.nonce)).release();
    await second.release();
    const history = join(root, 'history');
    const events: [number, number][] = [];
    for (const entry of await readdir(history)) {
      const row = JSON.parse(await readFile(join(history, entry, 'owner.json'), 'utf8'));
      events.push([Date.parse(row.acquiredAt), 1], [Date.parse(row.releasedAt), -1]);
    }
    expect(events).toHaveLength(6);
    let active = 0;
    const counts = events.sort(([a, x], [b, y]) => a - b || x - y).map(([, delta]) => (active += delta));
    expect(Math.max(...counts)).toBe(2);
    expect(active).toBe(0);
  } finally {
    if (!worker.killed) worker.kill();
  }
});
