import { test } from '../../../fixtures/test';

const both = { tag: ['@acceptance', '@regression'] };
const regression = { tag: '@regression' };

test.describe('User', () => {
  test.describe('Customer Management', () => {
    test('CM-02 Exact email lookup opens the expected customer', both, async ({ shop }) => {
      const { check, customer, list, editor } = shop;
      await check('seed', () => customer.seed());
      await check('search', () => list.search(customer.email));
      await check('open', () => list.open(customer.email));
      await check('verify', () => editor.identity(customer));
    });

    test('CM-05 Successful search yields no matching customer', regression, async ({ shop }) => {
      const { check, customer, list } = shop;
      await check('seed', () => customer.unused());
      await check('search', () => list.search(customer.email, false));
    });

    test('CM-01 One new customer persists with the submitted identity', both, async ({ shop }) => {
      const { check, customer, list, editor } = shop;
      await check('seed', () => customer.beginCreate());
      await check('create', async () => {
        await list.create();
        await editor.create(customer);
      });
      await check('search', () => list.reopen(customer.email));
      await check('verify', async () => {
        await editor.identity(customer);
        await customer.verify();
      });
    });

    test('CM-03 Surname changes without changing ID or email', both, async ({ shop }) => {
      const { check, customer, list, editor } = shop;
      await check('seed', () => customer.seed());
      await check('open', async () => {
        await list.reopen(customer.email);
        await editor.identity(customer);
      });
      await check('edit', () => editor.rename('Updated'));
      await check('search', () => list.reopen(customer.email));
      await check('verify', async () => {
        await editor.identity(customer, 'Updated');
        await customer.verify('Updated');
      });
    });

    test('CM-04 Deleted customer is absent from search and storage', both, async ({ shop }) => {
      const { check, customer, list, editor } = shop;
      await check('seed', () => customer.seed());
      await check('open', () => list.reopen(customer.email));
      await check('delete', () => editor.remove(customer, true));
      await check('search', () => list.search(customer.email, false));
      await check('verify', () => customer.absent());
    });

    test('CM-06 Duplicate rejected and original customer unchanged', regression, async ({ shop }) => {
      const { check, customer, list, editor } = shop;
      await check('seed', () => customer.seed());
      await check('reject', async () => {
        await list.create();
        await editor.create(customer, true);
      });
      await check('verify', () => customer.verify());
    });

    test('CM-07 Cancellation leaves the customer unchanged', regression, async ({ shop }) => {
      const { check, customer, list, editor } = shop;
      await check('seed', () => customer.seed());
      await check('open', () => list.reopen(customer.email));
      await check('cancel', () => editor.remove(customer, false));
      await check('search', () => list.reopen(customer.email));
      await check('verify', async () => {
        await editor.identity(customer);
        await customer.verify();
      });
    });

    test(
      'CM-08 One simulated rejection is visible without a success message',
      regression,
      async ({ shop }) => {
        const { check, customer, list, editor, rejectUpdate } = shop;
        await check('seed', () => customer.seed());
        await check('open', async () => {
          await list.reopen(customer.email);
          await editor.identity(customer);
        });
        await check('reject', () => rejectUpdate(() => editor.rename('Rejected', true)));
        await check('verify', () => customer.verify());
      },
    );
  });
});
