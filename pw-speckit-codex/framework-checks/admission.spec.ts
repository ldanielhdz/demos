import { test, expect } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { acquire, recoverSlot } from '../fixtures/admission';

test('unavailable or relative roots cannot admit work', async ({}, info) => {
  await expect(acquire(info.outputPath('absent'), 'a', 30)).rejects.toThrow(/storage/);
  await expect(acquire('relative', 'b', 30)).rejects.toThrow(/absolute/);
});

test('ownership is verified and a stale release cannot remove a new claim', async ({}, info) => {
  const root = info.outputPath('slots');
  await mkdir(root);
  const claim = await acquire(root, 'a');
  const file = join(root, 'slot-' + claim.slot, 'owner.json');
  const owner = JSON.parse(await readFile(file, 'utf8'));
  await expect(recoverSlot(root, claim.slot, 'wrong')).rejects.toThrow(/owner/);
  await writeFile(file, JSON.stringify({ ...owner, nonce: 'changed' }));
  await expect(claim.release()).rejects.toThrow(/owner/);
  await writeFile(file, JSON.stringify(owner));
  const recovery = await recoverSlot(root, claim.slot, owner.nonce);
  await expect(recoverSlot(root, claim.slot, owner.nonce)).rejects.toThrow();
  await recovery.release();
  const next = await acquire(root, 'b');
  await expect(recovery.release()).rejects.toThrow();
  expect(next.slot).toBe(claim.slot);
  await next.release();
});

test('incomplete owner metadata stays reserved through timeout', async ({}, info) => {
  const root = info.outputPath('slots');
  await mkdir(root);
  await mkdir(join(root, 'slot-1'));
  const claim = await acquire(root, 'first');
  expect(claim.slot).toBe(2);
  await expect(acquire(root, 'waiting', 60)).rejects.toThrow(/timeout/);
  await claim.release();
});
