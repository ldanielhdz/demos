import { expect, test } from '../../fixtures';
import { CustomerDetailsPage } from '../../pages/customers/customer-details.page';
import { CustomerListPage } from '../../pages/customers/customer-list.page';

test.describe('Customer Management', () => {
  test('creates and reads a customer through the Dashboard', { tag: '@acceptance' }, async ({
    authenticatedPage,
    customerTestData,
    graphql,
  }) => {
    const profile = customerTestData.prepareCustomer();
    const customers = new CustomerListPage(authenticatedPage);

    await customers.open();
    await customers.createCustomer(profile);
    await customerTestData.registerUiCreatedCustomer(profile.email);
    await customers.search(profile.email);
    await customers.expectCustomerVisible(profile.email);
    await customers.openCustomer(profile.email);

    const details = new CustomerDetailsPage(authenticatedPage);
    await details.expectProfile(profile);

    const persistedCustomer = await graphql.findCustomerByEmail(profile.email);
    expect(persistedCustomer).toMatchObject({
      ...profile,
      isStaff: false,
    });
  });

  test('searches and opens a test-owned customer', { tag: '@regression' }, async ({
    authenticatedPage,
    customerTestData,
  }) => {
    const seededCustomer = await customerTestData.createSeedCustomer();
    const customers = new CustomerListPage(authenticatedPage);

    await customers.open();
    await customers.search(seededCustomer.email);
    await customers.expectCustomerVisible(seededCustomer.email);
    await customers.openCustomer(seededCustomer.email);

    await new CustomerDetailsPage(authenticatedPage).expectProfile(seededCustomer);
  });

  test('shows an empty state for an unmatched search', { tag: '@regression' }, async ({
    authenticatedPage,
    customerTestData,
  }) => {
    const unmatchedCustomer = customerTestData.prepareCustomer();
    const customers = new CustomerListPage(authenticatedPage);

    await customers.open();
    await customers.search(unmatchedCustomer.email);
    await customers.expectNoCustomer(unmatchedCustomer.email);
  });

  test('shows a service error when the customer API fails', { tag: '@regression' }, async ({
    authenticatedPage,
    customerTestData,
    mockCustomerApiFailure,
  }) => {
    const unmatchedCustomer = customerTestData.prepareCustomer();
    const customers = new CustomerListPage(authenticatedPage);

    await customers.open();
    await mockCustomerApiFailure(authenticatedPage, unmatchedCustomer.email);
    await customers.search(unmatchedCustomer.email);
    await customers.expectServiceFailure();
  });
});
