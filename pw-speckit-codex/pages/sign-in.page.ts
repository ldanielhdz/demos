import { reserveLogin } from '../fixtures/login-window';
import type { Page } from '@playwright/test';
import { Blocked, type Settings } from '../support/settings';

export class SignIn {
  constructor(private page: Page) {}

  async enter(config: Settings, cached: boolean) {
    const login = this.page.locator('input[name=email]');
    const customers = this.page.getByText('Customers', { exact: true }).first();
    const denied = this.page
      .getByText(
        /invalid credentials|unable to log in|incorrect password|access denied|you don't have permission/i,
      )
      .first();
    await this.page.goto(config.dashboard);
    if (cached) {
      await customers.or(login).or(denied).first().waitFor();
      if (await login.isVisible()) return false;
    } else {
      await login.waitFor();
      if (new URL(this.page.url()).origin !== new URL(config.dashboard).origin)
        throw new Blocked('Unexpected sign-in destination');
      await login.fill(config.username);
      await this.page.locator('input[name=password]').fill(config.password);
      const submit = this.page.getByRole('button', { name: 'Sign in', exact: true });
      await submit.click({ trial: true });
      await reserveLogin(config.root);
      await submit.click();
    }
    await customers.or(denied).first().waitFor();
    if (await denied.isVisible()) throw new Blocked('Staff access denied');
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (r) =>
          r.request().method() === 'POST' &&
          r.request().postData()?.includes('"ListCustomers"') === true,
      ),
      customers.click(),
    ]);
    if (new URL(response.url()).href !== config.graphql)
      throw new Blocked('Dashboard and service endpoints differ');
    const body = await response.json();
    if (!response.ok() || body.errors?.length || !Array.isArray(body.data?.customers?.edges))
      throw new Blocked('Customer list access unavailable');
    const create = this.page.getByText('Create customer', { exact: true }).first();
    await create.or(denied).first().waitFor();
    if (await denied.isVisible()) throw new Blocked('Customer management denied');
    return true;
  }
}
