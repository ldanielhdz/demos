import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { hostname } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

type Owner = {
  attempt: string;
  run: string;
  slot: number;
  worker: string;
  pid: number;
  host: string;
  nonce: string;
  acquiredAt: string;
};

function timestamp() {
  return new Date().toISOString();
}

async function verify(dir: string, slot: number, nonce: string): Promise<Owner> {
  const owner = JSON.parse(await readFile(join(dir, 'owner.json'), 'utf8'));
  if (owner.nonce !== nonce || owner.slot !== slot || !/^[a-f0-9-]{36}$/.test(nonce))
    throw Error('Coordination owner mismatch');
  return owner;
}

function reservation(root: string, owner: Owner) {
  const { slot, nonce } = owner;
  const dir = join(root, 'slot-' + slot);
  let releasing = false;
  return {
    slot,
    acquiredAt: owner.acquiredAt,
    async release() {
      if (releasing) throw Error('Duplicate release');
      releasing = true;
      await verify(dir, slot, nonce);
      const row = { ...owner, releasedAt: timestamp() };
      const completion = join(dir, randomUUID() + '.completion');
      await writeFile(completion, JSON.stringify(row), { flag: 'wx', flush: true });
      await rename(completion, join(dir, 'owner.json'));
      await rename(dir, join(root, 'history', nonce));
    },
  };
}

export async function acquire(root: string, attempt: string, timeoutMs = 120000) {
  if (!isAbsolute(root)) throw Error('Coordination requires absolute root');
  const deadline = performance.now() + timeoutMs;
  let backoff = 25;
  while (performance.now() < deadline) {
    for (const slot of [1, 2]) {
      const dir = join(root, 'slot-' + slot);
      try {
        await mkdir(dir, { mode: 0o700 });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'EEXIST') continue;
        throw Error('Coordination storage unavailable');
      }
      // A failure after exclusive creation deliberately leaves the slot occupied.
      const owner: Owner = {
        slot,
        attempt,
        run: process.env.SALEOR_INTERNAL_RUN ?? attempt,
        worker: process.env.TEST_WORKER_INDEX ?? 'manual',
        nonce: randomUUID(),
        pid: process.pid,
        host: hostname(),
        acquiredAt: timestamp(),
      };
      await writeFile(join(dir, 'owner.json'), JSON.stringify(owner), { flag: 'wx', flush: true });
      await mkdir(join(root, 'history'), { recursive: true, mode: 0o700 });
      return reservation(root, owner);
    }
    await wait(Math.min(backoff, Math.max(0, deadline - performance.now())));
    backoff = Math.min(500, backoff * 2);
  }
  throw Error('Admission timeout');
}

// Only call after independent confirmation that the previous process tree stopped.
export async function recoverSlot(root: string, slot: number, nonce: string) {
  if (!isAbsolute(root) || ![1, 2].includes(slot)) throw Error('Invalid reservation');
  const dir = join(root, 'slot-' + slot);
  await verify(dir, slot, nonce);
  await writeFile(
    join(dir, nonce + '.recovery'),
    JSON.stringify({
      host: hostname(),
      pid: process.pid,
      at: timestamp(),
    }),
    { flag: 'wx', flush: true },
  );
  const owner = await verify(dir, slot, nonce);
  await mkdir(join(root, 'history'), { recursive: true, mode: 0o700 });
  return reservation(root, owner);
}
