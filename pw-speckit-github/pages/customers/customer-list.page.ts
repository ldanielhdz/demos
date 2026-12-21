import { expect, type Page } from '@playwright/test';
import type { CustomerProfile } from '../../fixtures/saleor-graphql';

export class CustomerListPage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.getByRole('link', { name: 'Customers', exact: true }).click();
  }

  async createCustomer(profile: CustomerProfile): Promise<void> {
    await this.page.getByRole('button', { name: 'Create customer', exact: true }).click();
    await this.page.getByLabel('First Name', { exact: true }).first().fill(profile.firstName);
    await this.page.getByLabel('Last Name', { exact: true }).first().fill(profile.lastName);
    await this.page.getByLabel('Email address', { exact: true }).fill(profile.email);
    await this.page.getByRole('button', { name: 'Save', exact: true }).click();
  }

  async search(email: string): Promise<void> {
    const searchBox = this.page.getByPlaceholder('Search customers', { exact: true });
    await searchBox.fill(email);
    await searchBox.press('Enter');
  }

  async expectCustomerVisible(email: string): Promise<void> {
    const grid = this.page.getByTestId('data-grid-canvas');
    await expect(grid).toBeVisible();
    // The canvas paints the rows. Its fallback table exposes their text to the DOM.
    await expect(grid.locator('tbody tr')).toHaveCount(1);
    await expect(grid.getByText(email, { exact: true })).toBeAttached();
  }

  async expectNoCustomer(email: string): Promise<void> {
    await expect(this.page.getByText(`No customers found for ${email}`, { exact: true })).toBeVisible();
  }

  async expectServiceFailure(): Promise<void> {
    await expect(this.page.getByRole('region', { name: /Notifications/ })).toContainText(
      'Customer service is temporarily unavailable.',
    );
  }

  async openCustomer(email: string): Promise<void> {
    await this.expectCustomerVisible(email);
    const grid = this.page.getByTestId('data-grid-canvas');
    // Hover the single row below the header to reveal Saleor's navigation link.
    const position = await grid.evaluate(canvas => ({
      x: canvas.clientWidth / 5,
      y: canvas.clientHeight * 0.75,
    }));
    await grid.hover({ position, force: true });
    await this.page.locator('[data-test-id="datagrid-row-anchor"]').click();
    await expect(this.page.getByRole('textbox', { name: 'Email address' })).toHaveValue(email);
  }
}
