import { test as base, expect, type Page } from '@playwright/test';
import { CustomerTestData } from './customer-test-data';
import { SaleorGraphql } from './saleor-graphql';

type FrameworkFixtures = {
  authenticatedPage: Page;
  graphql: SaleorGraphql;
  customerTestData: CustomerTestData;
  mockCustomerApiFailure: (page: Page, email: string) => Promise<void>;
  chromiumNetworkThrottle: void;
};

async function mockCustomerApiFailure(page: Page, email: string): Promise<void> {
  const endpoint = process.env.SALEOR_GRAPHQL_URL;
  if (!endpoint) {
    throw new Error('Missing required environment variable SALEOR_GRAPHQL_URL.');
  }

  await page.route(endpoint, async (route) => {
    const requestBody = route.request().postData();
    if (route.request().method() === 'POST' && requestBody?.includes('customers') && requestBody.includes(email)) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          errors: [{ message: 'Customer service is temporarily unavailable.' }],
        }),
      });
      return;
    }

    await route.continue();
  });
}

export const test = base.extend<FrameworkFixtures>({
  authenticatedPage: async ({ page }, use) => {
    await page.goto('/');
    await use(page);
  },

  graphql: async ({ page, request }, use) => {
    const dashboardUrl = process.env.SALEOR_DASHBOARD_URL;
    if (!dashboardUrl) {
      throw new Error('Missing required environment variable SALEOR_DASHBOARD_URL.');
    }

    const refreshCookie = (await page.context().cookies(dashboardUrl))
      .find(({ name }) => name === 'refreshToken');
    if (!refreshCookie?.value) {
      throw new Error('The authenticated Saleor Dashboard session has no refresh token.');
    }

    const saleor = new SaleorGraphql(request, refreshCookie.value);
    await saleor.assertCanManageUsers();
    await use(saleor);
  },

  customerTestData: async ({ graphql }, use, testInfo) => {
    const customerData = new CustomerTestData(graphql, testInfo.testId);
    try {
      await use(customerData);
    } finally {
      await customerData.cleanup();
    }
  },

  mockCustomerApiFailure: async ({}, use) => {
    await use(mockCustomerApiFailure);
  },

  chromiumNetworkThrottle: [
    async ({ page }, use, testInfo) => {
      if (testInfo.project.name !== 'chromium' || process.env.PW_FAST_3G !== '1') {
        await use();
        return;
      }

      const session = await page.context().newCDPSession(page);
      try {
        await session.send('Network.enable');
        await session.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: 150,
          downloadThroughput: (1_600 * 1_024) / 8,
          uploadThroughput: (750 * 1_024) / 8,
          connectionType: 'cellular3g',
        });
        await use();
      } finally {
        await session.detach();
      }
    },
    { auto: true },
  ],
});

export { expect };
