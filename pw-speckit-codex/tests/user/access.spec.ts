import { test } from '../../fixtures/test';

test.describe('User', () => {
  test(
    'US-01 Staff can open Customers and access search and creation',
    { tag: ['@acceptance', '@regression'] },
    async ({ shop }) => {
      await shop.check('open', () => shop.list.ready());
    },
  );
});
