import { expect, test, type Page } from '@playwright/test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { validateNetwork, throttle, mockUpdate } from '../fixtures/network';

test('only a selection including Chromium supports 3G', async () => {
  expect(() => validateNetwork(['edge'], '3g')).toThrow();
  expect(() => validateNetwork(['firefox'], 'slow')).toThrow();
  validateNetwork(['chromium', 'edge', 'firefox'], '3g');
  validateNetwork(['edge'], 'normal');
  const inert = {} as Page;
  await throttle(inert, 'edge', '3g');
  await throttle(inert, 'firefox', '3g');
  await throttle(inert, 'chromium', 'normal');
});

test('3G slows uncached Chromium transfers and update interception is scoped', async ({ page }) => {
  let forwarded = 0;
  const server = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.url === '/bytes') return res.end(Buffer.alloc(75000));
    if (req.url === '/graphql/') {
      forwarded++;
      return res.end(JSON.stringify({ live: true }));
    }
    res.setHeader('Content-Type', 'text/html');
    res.end('<title>Local network diagnostic</title>');
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw Error('Expected local port');
    const origin = 'http://127.0.0.1:' + address.port;
    await page.goto(origin);
    const mock = await mockUpdate(page, origin + '/graphql/', 'owned');
    const update = { operationName: 'UpdateCustomer', variables: { id: 'owned', input: {} } };
    const post = (payload: unknown) =>
      page.evaluate(async (body) => {
        const res = await fetch('/graphql/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        return res.json();
      }, payload);
    expect((await post(update)).data.customerUpdate.errors[0].code).toBe('INVALID');
    expect((await post({ ...update, variables: { id: 'other' } })).live).toBe(true);
    expect((await post({ operationName: 'CustomerDetails' })).live).toBe(true);
    await expect(post([update])).rejects.toThrow();
    expect(mock.count()).toBe(1);
    await mock.dispose();
    expect((await post(update)).live).toBe(true);
    expect(forwarded).toBe(3);
    const transfer = () =>
      page.evaluate(async () => {
        const start = performance.now();
        const bytes = await (await fetch('/bytes', { cache: 'no-store' })).arrayBuffer();
        if (bytes.byteLength !== 75000) throw Error('Incomplete transfer');
        return performance.now() - start;
      });
    const baseline = await transfer();
    await throttle(page, 'chromium', '3g');
    const slowed = await transfer();
    expect(slowed).toBeGreaterThan(baseline + 700);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
