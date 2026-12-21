import { test as base, type Page } from '@playwright/test';
import { acquire } from './admission';
import { Blocked, settings, type Settings } from '../support/settings';
import { existsSync, readFileSync, unlinkSync } from 'node:fs';
import { eventPath, runId } from '../support/run';
import { Evidence } from './evidence';
import { join } from 'node:path';
import { CustomerList } from '../pages/customer-list.page';
import { CustomerEditor } from '../pages/customer-editor.page';
import { Customers } from './customers';
import { authenticate } from './auth';
import { mockUpdate, throttle } from './network';

type Admission = { config: Settings; evidence: Evidence; attempt: string };
export const admitted = base.extend<{ admission: Admission }>({
  admission: [
    async ({}, use, info) => {
      const evidence = new Evidence(info);
      const attempt = [runId, info.testId, info.retry].join('-');
      const { config, claim } = await evidence.check('admission', async () => {
        try {
          const config = settings();
          if (info.retry) {
            const previous = eventPath(info.testId, info.retry - 1);
            const events = existsSync(previous)
              ? readFileSync(previous, 'utf8')
                  .trim()
                  .split('\n')
                  .map((line) => JSON.parse(line))
              : [];
            if (
              !events.some((e) => e.step === 'cleanup' && e.status === 'passed') ||
              !events.some((e) => e.step === 'release' && e.status === 'passed')
            )
              throw new Blocked('Previous attempt requires recovery');
          }
          const claim = await acquire(config.root, attempt);
          evidence.slot = claim.slot;
          return { config, claim };
        } catch {
          throw new Blocked('Admission unavailable');
        }
      });
      try {
        await use({ config, evidence, attempt });
      } finally {
        await evidence.check('release', () => claim.release());
      }
    },
    { auto: true, timeout: 145000 },
  ],
});

type Session = {
  list: CustomerList;
  editor: CustomerEditor;
  customer: Customers;
  check: Evidence['check'];
  rejectUpdate: (save: () => Promise<void>) => Promise<void>;
};
export const test = admitted.extend<{ shop: Session }, { authFile: string }>({
  authFile: [
    async ({}, use, worker) => {
      const path = join('playwright/.auth', runId, worker.project.name, worker.workerIndex + '.json');
      try {
        await use(path);
      } finally {
        if (existsSync(path)) unlinkSync(path);
      }
    },
    { scope: 'worker' },
  ],
  shop: [
    async ({ admission, browser, playwright, authFile }, use, info) => {
      const { config, evidence, attempt } = admission;
      evidence.browserVersion = browser.version();
      const check = evidence.check.bind(evidence);
      const request = await playwright.request.newContext();
      const customer = new Customers(request, config, attempt);
      let page: Page | undefined;
      try {
        const file = authFile;
        page = await check('authorization', async () => {
          try {
            await customer.preflight();
          } catch {
            throw new Blocked('Service access unavailable');
          }
          return authenticate(browser, config, file, info.title.startsWith('US-01'), (page) =>
            throttle(page, info.project.name, process.env.SALEOR_NETWORK ?? 'normal'),
          );
        });
        const list = new CustomerList(page),
          editor = new CustomerEditor(page);
        const current = page;
        async function rejectUpdate(save: () => Promise<void>) {
          const mock = await mockUpdate(current, config.graphql, customer.id);
          try {
            await save();
            if (mock.count() !== 1) throw Error('Expected exactly one simulated rejection');
          } finally {
            await mock.dispose();
          }
        }
        await use({ list, editor, customer, check, rejectUpdate });
      } finally {
        await check('cleanup', async () => {
          try {
            await page?.context().close();
          } finally {
            try {
              await customer.cleanup();
            } finally {
              await request.dispose();
            }
          }
        });
      }
    },
    { timeout: process.env.SALEOR_NETWORK === '3g' ? 360000 : 90000 },
  ],
});
