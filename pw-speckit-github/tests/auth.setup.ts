import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { LoginPage } from '../pages/auth/login.page';

const authFile = path.resolve(__dirname, '..', 'playwright', '.auth', 'user.json');

function requiredEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name}.`);
  }

  return value;
}

test('authenticate the Saleor staff user', { tag: '@regression' }, async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.open();
  await loginPage.signIn(
    requiredEnvironmentVariable('SALEOR_USERNAME'),
    requiredEnvironmentVariable('SALEOR_PASSWORD'),
  );
  await expect(page).toHaveURL(/dashboard/i);

  await mkdir(path.dirname(authFile), { recursive: true });
  await page.context().storageState({ path: authFile });
});
