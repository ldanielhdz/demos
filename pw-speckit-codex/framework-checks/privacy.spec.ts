import { test, expect } from '@playwright/test';
import { timeline } from '../reporters/certification';

test('partial recordings preserve only approved fields and labels', () => {
  const secret = 'sensitive@example.org';
  const input = {
    step: 'admission',
    status: 'started',
    cause: secret,
    slot: secret,
    time: Date.now(),
    token: secret,
    browserVersion: secret,
    recovery: secret,
    error: secret,
  };
  const events = timeline(
    [input, { ...input, step: secret }, { ...input, status: secret }]
      .map((e) => JSON.stringify(e))
      .join('\n') + '\n{"step":',
  );
  expect(events).toHaveLength(1);
  expect(JSON.stringify(events)).not.toContain(secret);
});
