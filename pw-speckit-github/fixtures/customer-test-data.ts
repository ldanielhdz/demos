import { randomUUID } from 'node:crypto';
import { SaleorGraphql, type CustomerProfile, type SaleorUser } from './saleor-graphql';

export type CustomerLifecycleState =
  | 'prepared'
  | 'created'
  | 'updated'
  | 'deleted'
  | 'cleaned';

interface TestOwnedCustomer extends CustomerProfile {
  ownerTestId: string;
  saleorUserId: string | null;
  lifecycleState: CustomerLifecycleState;
  isStaff: false;
}

export class CustomerTestData {
  private readonly customers = new Map<string, TestOwnedCustomer>();

  constructor(
    private readonly graphql: SaleorGraphql,
    private readonly ownerTestId: string,
  ) {}

  prepareCustomer(): CustomerProfile {
    const suffix = randomUUID();
    const profile: CustomerProfile = {
      email: `saleor-test-${suffix}@example.test`,
      firstName: 'Automation',
      lastName: `Customer-${suffix.slice(0, 8)}`,
    };

    this.customers.set(profile.email, {
      ...profile,
      ownerTestId: this.ownerTestId,
      saleorUserId: null,
      lifecycleState: 'prepared',
      isStaff: false,
    });

    return profile;
  }

  async createSeedCustomer(): Promise<SaleorUser> {
    const profile = this.prepareCustomer();
    const user = await this.graphql.createCustomer(profile);
    this.recordCreatedCustomer(user);
    return user;
  }

  async registerUiCreatedCustomer(email: string): Promise<SaleorUser> {
    const record = this.requireOwnedCustomer(email);
    const user = await this.graphql.findCustomerByEmail(email);

    if (!user) {
      throw new Error('The Dashboard-created test customer was not found for cleanup registration.');
    }

    this.assertSameCustomer(record, user);
    record.saleorUserId = user.id;
    record.lifecycleState = 'created';
    return user;
  }

  markUpdated(email: string): void {
    const record = this.requireOwnedCustomer(email);
    record.lifecycleState = 'updated';
  }

  async markDeleted(email: string): Promise<void> {
    const record = this.requireOwnedCustomer(email);
    const user = await this.graphql.findCustomerByEmail(email);

    if (user) {
      this.assertSameCustomer(record, user);
      throw new Error('The Dashboard deletion did not remove the test-owned customer.');
    }

    record.lifecycleState = 'deleted';
  }

  async cleanup(): Promise<void> {
    for (const record of this.customers.values()) {
      const user = await this.graphql.findCustomerByEmail(record.email);
      if (!user) {
        record.lifecycleState = 'cleaned';
        continue;
      }

      this.assertSameCustomer(record, user);
      record.saleorUserId = user.id;
      await this.graphql.deleteCustomer(user.id);

      if (await this.graphql.findCustomerByEmail(record.email)) {
        throw new Error('The registered test customer remained after GraphQL cleanup.');
      }

      record.lifecycleState = 'cleaned';
    }
  }

  private recordCreatedCustomer(user: SaleorUser): void {
    const record = this.requireOwnedCustomer(user.email);
    this.assertSameCustomer(record, user);
    record.saleorUserId = user.id;
    record.lifecycleState = 'created';
  }

  private requireOwnedCustomer(email: string): TestOwnedCustomer {
    const record = this.customers.get(email);
    if (!record) {
      throw new Error('The customer is not registered to the current Playwright test.');
    }

    return record;
  }

  private assertSameCustomer(record: TestOwnedCustomer, user: SaleorUser): void {
    if (user.isStaff) {
      throw new Error('A test-owned customer unexpectedly has staff status.');
    }

    if (record.saleorUserId && record.saleorUserId !== user.id) {
      throw new Error('The test-owned customer email resolved to a different Saleor user.');
    }
  }
}
