import { test, expect } from '@playwright/test';
import { settings, Blocked } from '../support/settings';
import { authorize } from '../fixtures/auth';

test('missing settings fail before work', () => {
  expect(() => settings({})).toThrow(Blocked);
});

test('stale cached session renews once with a new context', async () => {
  const attempts: boolean[] = [];
  await authorize(true, async (cached) => {
    attempts.push(cached);
    return !cached;
  });
  expect(attempts).toEqual([true, false]);
});

test('staff denial blocks work without repeated login', async () => {
  let calls = 0,
    writes = 0;
  await expect(
    authorize(false, async () => {
      calls++;
      return false;
    }).then(() => writes++),
  ).rejects.toThrow(Blocked);
  expect([calls, writes]).toEqual([1, 0]);
});

import { reserveLogin } from '../fixtures/login-window';
import { mkdir } from 'node:fs/promises';

test('two workers cannot submit a fresh sign-in in the same second', async ({}, info) => {
  const root = info.outputPath('login');
  await mkdir(root);
  const times = await Promise.all([reserveLogin(root), reserveLogin(root)]);
  expect(Math.abs(times[0] - times[1])).toBeGreaterThanOrEqual(1);
});
