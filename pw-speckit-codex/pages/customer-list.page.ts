import { Page, expect } from '@playwright/test';

export class CustomerList {
  constructor(private page: Page) {}
  private get searchBox() {
    return this.page.getByPlaceholder('Search customers');
  }
  private get createAction() {
    return this.page.getByText('Create customer', { exact: true }).first();
  }
  async ready() {
    await expect(this.searchBox).toBeVisible();
    await expect(this.createAction).toBeVisible();
    await expect(
      this.page
        .locator('canvas')
        .first()
        .or(this.page.getByText(/No customers/i).first())
        .first(),
    ).toBeVisible();
  }
  async create() {
    await this.createAction.click();
  }
  async returnToList() {
    if (!(await this.searchBox.isVisible()))
      await this.page.getByRole('button', { name: 'All customers' }).click();
    await this.searchBox.waitFor();
  }
  async search(email: string, found = true) {
    await this.searchBox.waitFor();
    if ((await this.searchBox.inputValue()) === email) {
      await this.searchBox.fill('');
      await this.searchBox.press('Enter');
      await expect
        .poll(() => new URL(this.page.url()).search.includes(encodeURIComponent(email)))
        .toBe(false);
    }
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (r) => {
          const req = r.request();
          if (req.method() !== 'POST' || !req.postData()?.includes(email)) return false;
          return req.postDataJSON()?.operationName === 'ListCustomers';
        },
        { timeout: 20000 },
      ),
      this.searchBox.fill(email).then(() => this.searchBox.press('Enter')),
    ]);
    const result = await response.json();
    expect(response.ok()).toBeTruthy();
    expect(result.errors?.length ?? 0).toBe(0);
    const edges = result.data.customers.edges;
    expect(edges).toHaveLength(found ? 1 : 0);
    if (found) {
      expect(edges[0].node.email).toBe(email);
      await expect(this.page.getByText(email, { exact: true })).toHaveCount(1);
    } else
      await expect(
        this.page.getByText('No customers found for ' + email, { exact: true }),
      ).toBeVisible();
  }
  async reopen(email: string) {
    await this.returnToList();
    await this.search(email);
    await this.open(email);
  }
  async open(email: string) {
    // Glide renders accessible cells off-screen. Click the first painted data row
    // only after an exact, unique search and confirm identity before edits.
    await expect(this.page.getByText(email, { exact: true })).toHaveCount(1);
    const grid = this.page.locator('canvas').first();
    await grid.scrollIntoViewIfNeeded();
    const bounds = await grid.boundingBox();
    if (!bounds || bounds.height < 60) throw Error('Customer row not painted');
    await this.page.mouse.click(bounds.x + 145, bounds.y + 61);
    await expect(this.page.locator('input[name=email]')).toHaveValue(email);
  }
}
