import { expect, test } from '../../fixtures';
import { CustomerListPage } from '../../pages/customers/customer-list.page';

test.describe('User', () => {
  test('creates a customer that is not staff', { tag: '@acceptance' }, async ({
    authenticatedPage,
    customerTestData,
    graphql,
  }) => {
    const profile = customerTestData.prepareCustomer();
    const customers = new CustomerListPage(authenticatedPage);

    await customers.open();
    await customers.createCustomer(profile);
    await customerTestData.registerUiCreatedCustomer(profile.email);

    const persistedCustomer = await graphql.findCustomerByEmail(profile.email);
    expect(persistedCustomer).toMatchObject({
      ...profile,
      isStaff: false,
    });
  });
});
