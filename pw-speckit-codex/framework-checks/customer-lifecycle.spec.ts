import { test, expect, type APIRequestContext } from '@playwright/test';
import { Customers } from '../fixtures/customers';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';

for (const situation of [
  'timeout',
  'staff',
  'other',
  'deleted',
  'blocked',
  'wrong ID',
  'failed lookup',
]) {
  test('reconcile ' + situation, async ({}, info) => {
    const root = info.outputPath('private');
    mkdirSync(root, { recursive: true });
    let user: any = null;
    let deletes = 0;
    let failRead = false;
    const request = {
      post: async (_url: string, { data }: any) => {
        if (failRead) throw new Error('timeout');
        let result;
        if (data.query.includes('customerDelete')) {
          deletes++;
          if (situation === 'blocked') throw new Error('access denied');
          result = { customerDelete: { user, errors: [] } };
          user = null;
        } else if (data.query.includes('customers(')) result = { customers: { edges: [] } };
        else result = { user };
        return { ok: () => true, json: async () => ({ data: result }) };
      },
    } as unknown as APIRequestContext;
    const fixture = new Customers(
      request,
      { graphql: 'https://mock.invalid/', token: 'fake', root },
      'offline',
    );
    await fixture.preflight();
    await fixture.beginCreate();
    user = {
      id: 'customer-1',
      email: fixture.email,
      firstName: fixture.firstName,
      lastName: fixture.lastName,
      isStaff: false,
    };
    if (situation !== 'timeout') await fixture.verify();
    if (situation === 'staff') user.isStaff = true;
    if (situation === 'other') user.firstName = 'someone else';
    if (situation === 'wrong ID') user.id = 'different';
    if (situation === 'failed lookup') {
      failRead = true;
      await expect(fixture.absent()).rejects.toThrow();
    }
    if (situation === 'deleted') {
      user = null;
      await fixture.absent();
    }
    if (['timeout', 'deleted'].includes(situation)) await fixture.cleanup();
    else {
      await expect(fixture.cleanup()).rejects.toThrow(/Recovery required/);
      const dir = root + '/intents';
      const record = JSON.parse(readFileSync(dir + '/' + readdirSync(dir)[0], 'utf8'));
      expect(record.state).toBe('recovery');
    }
    expect(deletes).toBe(['timeout', 'blocked'].includes(situation) ? 1 : 0);
  });
}
