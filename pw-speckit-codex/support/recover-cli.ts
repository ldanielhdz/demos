import { request } from '@playwright/test';
import { join } from 'node:path';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { acquire, recoverSlot } from '../fixtures/admission';
import { Saleor } from '../fixtures/graphql';
import { settings } from './settings';
import { recoverIntent, type Intent } from './recovery';

async function main() {
  const config = settings();
  const [mode, value, nonce, confirmation] = process.argv.slice(2);
  const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
  const directory = join(config.root, 'intents');
  const entries = (): Intent[] =>
    existsSync(directory)
      ? readdirSync(directory)
          .filter((file) => file.endsWith('.json'))
          .map((file) => JSON.parse(readFileSync(join(directory, file), 'utf8')))
      : [];
  if (mode === 'list') {
    for (const row of entries().filter((i) => i.state !== 'absent'))
      console.log(row.ref, row.state, row.operation);
    return;
  }
  if (mode === 'intent' && uuid.test(value)) {
    const item = entries().find((i) => i.ref === value);
    if (!item || item.state !== 'recovery') throw Error('No recovery entry');
    const claim = await acquire(config.root, 'recover-' + value);
    try {
      await reconcileOwned([item]);
    } finally {
      await claim.release();
    }
    return;
  }
  if (
    mode === 'slot' &&
    ['1', '2'].includes(value) &&
    uuid.test(nonce) &&
    confirmation === '--confirmed-stopped'
  ) {
    const file = join(config.root, 'slot-' + value, 'owner.json');
    const owner = JSON.parse(readFileSync(file, 'utf8'));
    if (!owner.attempt || owner.nonce !== nonce) throw Error('Slot mismatch');
    const claim = await recoverSlot(config.root, Number(value), nonce);
    const items = entries().filter((i) => i.attempt === owner.attempt && i.state !== 'absent');
    // On uncertainty keep the claim for human investigation.
    await reconcileOwned(items);
    await claim.release();
    return;
  }
  throw Error('Invalid recovery arguments');

  async function reconcileOwned(items: Intent[]) {
    const api = await request.newContext();
    try {
      const service = new Saleor(api, config);
      for (const item of items) {
        await recoverIntent(service, config.root, config.graphql, item.ref);
        console.log('Verified absence', item.ref);
      }
    } finally {
      await api.dispose();
    }
  }
}
main().catch(() => {
  console.error('Recovery incomplete. Check the private journal and docs/recovery.md.');
  process.exitCode = 1;
});
