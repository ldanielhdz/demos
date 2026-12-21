import { mkdirSync, renameSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Customer, Identity } from '../fixtures/graphql';
import type { Saleor } from '../fixtures/graphql';

export interface Intent extends Identity {
  ref: string;
  attempt: string;
  graphql: string;
  id: string;
  state: 'pending' | 'owned' | 'deleting' | 'absent' | 'recovery';
  operation: 'create' | 'delete';
  failure?: string;
}

export function save(root: string, intent: Intent) {
  const dir = join(root, 'intents');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const temp = join(dir, randomUUID() + '.tmp');
  writeFileSync(temp, JSON.stringify(intent), { mode: 0o600, flag: 'wx', flush: true });
  renameSync(temp, join(dir, intent.ref + '.json'));
}

export function assertOwner(intent: Intent, value: Customer) {
  if (
    value.isStaff ||
    value.email !== intent.email ||
    value.firstName !== intent.firstName ||
    (intent.id && value.id !== intent.id)
  )
    throw new Error('Customer ownership mismatch');
}

// Call only while holding the original reservation or a recovery slot.
export async function reconcile(service: Saleor, root: string, intent: Intent) {
  if (intent.state === 'absent') return;
  try {
    await service.preflight();
    const record = await service.lookup(intent.id ? { id: intent.id } : { email: intent.email });
    if (record) {
      assertOwner(intent, record);
      if (intent.operation === 'delete') throw new Error('Unconfirmed previous deletion');
      intent.id = record.id;
      intent.state = 'owned';
      save(root, intent);
      const current = await service.lookup({ id: intent.id });
      if (!current) throw new Error('Inconsistent identity');
      assertOwner(intent, current);
      intent.state = 'deleting';
      intent.operation = 'delete';
      save(root, intent);
      await service.remove(intent.id);
      if (await service.lookup({ id: intent.id })) throw new Error('Removal unconfirmed');
    } else if (!intent.id) {
      throw new Error('Unconfirmed creation');
    }
    if (await service.lookup({ email: intent.email })) throw new Error('Email still present');
    intent.state = 'absent';
    delete intent.failure;
    save(root, intent);
  } catch {
    intent.state = 'recovery';
    intent.failure = 'Unable to verify ' + intent.operation;
    save(root, intent);
    throw new Error('Recovery required: ' + intent.ref);
  }
}

export async function recoverIntent(service: Saleor, root: string, graphql: string, ref: string) {
  if (!/^[a-f0-9-]{36}$/.test(ref)) throw new Error('Invalid recovery reference');
  const item: Intent = JSON.parse(readFileSync(join(root, 'intents', ref + '.json'), 'utf8'));
  if (
    item.ref !== ref ||
    item.graphql !== graphql ||
    item.email !== 'pw-' + ref + '@example.invalid' ||
    item.firstName !== 'Test' + ref.slice(0, 8)
  )
    throw new Error('Invalid recovery identity');
  await reconcile(service, root, item);
}
