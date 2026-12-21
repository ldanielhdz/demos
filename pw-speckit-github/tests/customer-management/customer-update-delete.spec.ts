import { expect, test } from '../../fixtures';
import { CustomerDetailsPage } from '../../pages/customers/customer-details.page';
import { CustomerListPage } from '../../pages/customers/customer-list.page';

test.describe('Customer Management', () => {
  test('updates a test-owned customer profile', { tag: '@acceptance' }, async ({
    authenticatedPage,
    customerTestData,
    graphql,
  }) => {
    const customer = await customerTestData.createSeedCustomer();
    const updatedProfile = {
      email: customer.email,
      firstName: 'Updated',
      lastName: customer.lastName,
    };
    const customers = new CustomerListPage(authenticatedPage);

    await customers.open();
    await customers.search(customer.email);
    await customers.openCustomer(customer.email);

    const details = new CustomerDetailsPage(authenticatedPage);
    await details.updateProfile(updatedProfile);
    await details.expectProfile(updatedProfile);

    const persistedCustomer = await graphql.findCustomerByEmail(customer.email);
    expect(persistedCustomer).toMatchObject({
      ...updatedProfile,
      isStaff: false,
    });
    customerTestData.markUpdated(customer.email);
  });

  test('keeps a customer unchanged when deletion is cancelled', { tag: '@regression' }, async ({
    authenticatedPage,
    customerTestData,
    graphql,
  }) => {
    const customer = await customerTestData.createSeedCustomer();
    const customers = new CustomerListPage(authenticatedPage);

    await customers.open();
    await customers.search(customer.email);
    await customers.openCustomer(customer.email);
    await new CustomerDetailsPage(authenticatedPage).cancelDeletion();

    const persistedCustomer = await graphql.findCustomerByEmail(customer.email);
    expect(persistedCustomer).toMatchObject({
      id: customer.id,
      email: customer.email,
      firstName: customer.firstName,
      lastName: customer.lastName,
      isStaff: false,
    });
  });

  test('deletes a test-owned customer', { tag: '@acceptance' }, async ({
    authenticatedPage,
    customerTestData,
    graphql,
  }) => {
    const customer = await customerTestData.createSeedCustomer();
    const customers = new CustomerListPage(authenticatedPage);

    await customers.open();
    await customers.search(customer.email);
    await customers.openCustomer(customer.email);
    await new CustomerDetailsPage(authenticatedPage).confirmDeletion();

    await customerTestData.markDeleted(customer.email);
    expect(await graphql.findCustomerByEmail(customer.email)).toBeNull();
  });
});
