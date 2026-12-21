import { Page, expect } from '@playwright/test';
import type { Identity } from '../fixtures/graphql';
export class CustomerEditor {
  constructor(private page: Page) {}
  async identity(customer: Identity, last = customer.lastName) {
    await expect(this.page.locator('[name=email]')).toHaveValue(customer.email);
    await expect(this.page.locator('[name=firstName]')).toHaveValue(customer.firstName);
    await expect(this.page.locator('[name=lastName]')).toHaveValue(last);
  }

  private async save(operation: string) {
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (r) => r.request().method() === 'POST' && r.request().postData()?.includes(operation) === true,
        { timeout: 20000 },
      ),
      this.page.getByRole('button', { name: 'Save', exact: true }).click(),
    ]);
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.errors?.length ?? 0).toBe(0);
    return body.data;
  }

  async create(customer: Identity, duplicate = false) {
    await this.page.locator('[name=customerFirstName]').fill(customer.firstName);
    await this.page.locator('[name=customerLastName]').fill(customer.lastName);
    await this.page.locator('[name=email]').fill(customer.email);
    const result = await this.save('CreateCustomer');
    if (duplicate) {
      await expect(this.page.getByText(/user with this email already exists/i).first()).toBeVisible();
    } else {
      expect(result.customerCreate.errors).toHaveLength(0);
      await this.identity(customer);
    }
  }

  async rename(lastName: string, rejected = false) {
    await this.page.locator('[name=lastName]').fill(lastName);
    const result = await this.save('UpdateCustomer');
    if (rejected) {
      await expect(this.page.getByText('Simulated rejection', { exact: true }).first()).toBeVisible();
      await expect(this.page.getByText(/successfully updated|changes saved/i)).toHaveCount(0);
    } else {
      expect(result.customerUpdate.errors).toHaveLength(0);
      await expect(this.page.locator('[name=lastName]')).toHaveValue(lastName);
    }
  }

  async remove(customer: Identity, confirm: boolean) {
    await this.identity(customer);
    await this.page.locator('[data-test-id=show-more-button]').click();
    await this.page.getByRole('menuitem', { name: 'Delete user' }).click();
    const dialog = this.page.getByRole('dialog');
    await expect(dialog).toContainText(customer.email);
    await dialog.getByRole('button', { name: confirm ? 'Delete' : 'Back', exact: true }).click();
    await expect(dialog).toBeHidden();
    if (confirm) await expect(this.page.getByPlaceholder('Search customers')).toBeVisible();
  }
}
