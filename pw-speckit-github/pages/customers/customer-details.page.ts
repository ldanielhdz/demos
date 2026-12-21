import { expect, type Page } from '@playwright/test';
import type { CustomerProfile } from '../../fixtures/saleor-graphql';

export class CustomerDetailsPage {
  constructor(private readonly page: Page) {}

  async expectProfile(profile: CustomerProfile): Promise<void> {
    await expect(this.page.getByRole('textbox', { name: 'Email address' })).toHaveValue(profile.email);
    await expect(this.page.getByRole('textbox', { name: 'First Name' })).toHaveValue(profile.firstName);
    await expect(this.page.getByRole('textbox', { name: 'Last Name' })).toHaveValue(profile.lastName);
  }

  async updateProfile(profile: CustomerProfile): Promise<void> {
    await this.page.getByRole('button', { name: 'Edit', exact: true }).click();
    await this.page.getByLabel('First Name', { exact: true }).first().fill(profile.firstName);
    await this.page.getByLabel('Last Name', { exact: true }).first().fill(profile.lastName);
    await this.page.getByRole('button', { name: 'Save', exact: true }).click();
  }

  async requestDeletion(): Promise<void> {
    await this.page.getByRole('button', { name: 'More actions' }).click();
    await this.page.getByRole('menuitem', { name: 'Delete user' }).click();
  }

  async cancelDeletion(): Promise<void> {
    await this.requestDeletion();
    const dialog = this.page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(dialog).toBeHidden();
  }

  async confirmDeletion(): Promise<void> {
    await this.requestDeletion();
    await this.page
      .getByRole('dialog')
      .getByRole('button', { name: /delete/i })
      .click();
  }
}
