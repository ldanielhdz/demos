import type { Page, Route } from '@playwright/test';

export function validateNetwork(projects: string[], profile: string) {
  if (profile !== 'normal' && profile !== '3g') throw Error('Invalid network profile');
  if (profile === '3g' && !projects.includes('chromium'))
    throw Error('3G requires the Chromium project');
}

export async function throttle(page: Page, project: string, profile: string): Promise<void> {
  if (project !== 'chromium' || profile !== '3g') return;
  const session = await page.context().newCDPSession(page);
  page.once('close', () => {
    void session.detach().catch(() => {});
  });
  await session.send('Network.emulateNetworkConditionsByRule', {
    offline: false,
    matchedNetworkConditions: [
      {
        urlPattern: '',
        latency: 400,
        downloadThroughput: 50000,
        uploadThroughput: 50000,
      },
    ],
  });
}

export async function mockUpdate(page: Page, graphql: string, id: string) {
  if (!id) throw Error('An owned customer ID is required');
  let hits = 0;
  const endpoint = new URL(graphql);
  const matches = (url: URL) => url.origin === endpoint.origin && url.pathname === endpoint.pathname;
  const handler = async (route: Route) => {
    const request = route.request();
    if (request.method() !== 'POST') return route.fallback();
    let payload;
    try {
      payload = request.postDataJSON();
    } catch {
      return route.abort();
    }
    const update = (op: { operationName?: string }) => op?.operationName === 'UpdateCustomer';
    if (Array.isArray(payload)) return payload.some(update) ? route.abort() : route.fallback();
    if (!update(payload)) return route.fallback();
    if (!payload.variables?.id) return route.abort();
    if (payload.variables.id !== id) return route.fallback();
    hits++;
    await route.fulfill({
      json: {
        data: {
          customerUpdate: {
            __typename: 'CustomerUpdate',
            user: null,
            errors: [
              {
                __typename: 'AccountError',
                code: 'INVALID',
                field: 'lastName',
                message: 'Simulated rejection',
              },
            ],
          },
        },
      },
    });
  };
  await page.route(matches, handler);
  return {
    count: () => hits,
    async dispose() {
      await page.unroute(matches, handler);
    },
  };
}
