import type { Browser, BrowserContext } from '@playwright/test';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { SignIn } from '../pages/sign-in.page';
import { Blocked, type Settings } from '../support/settings';

export async function authorize(cached: boolean, enter: (reuse: boolean) => Promise<boolean>) {
  if (cached && (await enter(true))) return;
  if (!(await enter(false))) throw new Blocked('Staff access unavailable');
}

export async function authenticate(
  browser: Browser,
  config: Settings,
  file: string,
  fresh: boolean,
  prepare: (page: import('@playwright/test').Page) => Promise<void>,
) {
  let context: BrowserContext | undefined;
  try {
    await authorize(!fresh && existsSync(file), async (reuse) => {
      await context?.close();
      context = await browser.newContext({ storageState: reuse ? file : undefined });
      const page = await context.newPage();
      page.setDefaultTimeout(process.env.SALEOR_NETWORK === '3g' ? 300000 : 15000);
      await prepare(page);
      if (!(await new SignIn(page).enter(config, reuse))) return false;
      if (!reuse) {
        mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
        await context.storageState({ path: file, indexedDB: true });
      }
      return true;
    });
    return context!.pages()[0];
  } catch (error) {
    await context?.close();
    throw error;
  }
}
