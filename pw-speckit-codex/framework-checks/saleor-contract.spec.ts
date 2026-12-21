import { test, expect, type APIRequestContext } from '@playwright/test';
import { Customers } from '../fixtures/customers';
import { Saleor } from '../fixtures/graphql';
import { mkdirSync } from 'node:fs';

const graphql = 'https://mock.invalid/graphql/';
for (const [name, response] of Object.entries({
  denied: { errors: [{ message: 'private' }], data: { customers: null } },
  malformed: { data: {} },
  inaccessible: { data: { customers: null } },
})) {
  test('block ' + name + ' before changes', async () => {
    const request = {
      post: async () => ({ ok: () => true, json: async () => response }),
    } as unknown as APIRequestContext;
    const fixture = new Customers(request, { graphql, token: 'fake', root: '.' }, 'offline');
    await expect(fixture.preflight()).rejects.toThrow(/access/);
    await expect(fixture.seed()).rejects.toThrow();
    await fixture.cleanup();
  });
}

test('seed without invitation and verify deletion by ID', async ({}, info) => {
  const root = info.outputPath('private');
  mkdirSync(root, { recursive: true });
  let user: any = null;
  let deletes = 0;
  const request = {
    post: async (url: string, { data, maxRedirects }: any) => {
      expect(url).toBe(graphql);
      expect(maxRedirects).toBe(0);
      let result;
      if (data.query.includes('customerCreate')) {
        const { input } = data.variables;
        expect(Object.keys(input).sort()).toEqual(['email', 'firstName', 'lastName']);
        user = { ...input, isStaff: false, id: 'customer-1' };
        result = { customerCreate: { user, errors: [] } };
      } else if (data.query.includes('customerDelete')) {
        deletes++;
        expect(data.variables.id).toBe(user.id);
        result = { customerDelete: { user, errors: [] } };
        user = null;
      } else if (data.query.includes('customers(')) result = { customers: { edges: [] } };
      else result = { user };
      return { ok: () => true, json: async () => ({ data: result }) };
    },
  } as unknown as APIRequestContext;
  const fixture = new Customers(request, { graphql, token: 'fake', root }, 'offline');
  await fixture.preflight();
  await fixture.seed();
  expect(fixture.id).toBe('customer-1');
  await fixture.verify();
  await fixture.cleanup();
  await fixture.cleanup();
  expect(deletes).toBe(1);
});

test('errors and malformed lookups cannot prove absence or mutation success', async () => {
  for (const response of [
    { data: {} },
    { data: { user: null }, errors: [{}] },
    { data: { customerCreate: { errors: [{}] } } },
  ]) {
    const request = {
      post: async () => ({ ok: () => true, json: async () => response }),
    } as unknown as APIRequestContext;
    const service = new Saleor(request, { graphql, token: 'fake' });
    await expect(service.lookup({ id: 'fake' })).rejects.toThrow();
    await expect(
      service.seed({ email: 'x@example.invalid', firstName: 'A', lastName: 'B' }),
    ).rejects.toThrow();
  }
});
