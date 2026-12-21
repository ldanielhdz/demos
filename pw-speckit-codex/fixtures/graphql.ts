import type { APIRequestContext } from '@playwright/test';

export type Identity = { email: string; firstName: string; lastName: string };
export type Customer = Identity & { id: string; isStaff: boolean };
const fields = 'id email firstName lastName isStaff';

function customer(value: Partial<Customer> | null): Customer {
  if (
    !value ||
    !value.id ||
    typeof value.id !== 'string' ||
    typeof value.email !== 'string' ||
    typeof value.firstName !== 'string' ||
    typeof value.lastName !== 'string' ||
    typeof value.isStaff !== 'boolean'
  )
    throw new Error('Invalid customer response');
  return value as Customer;
}

export class Saleor {
  constructor(
    private request: APIRequestContext,
    private settings: { graphql: string; token: string },
  ) {}

  private async call(query: string, variables: object = {}) {
    const response = await this.request
      .post(this.settings.graphql, {
        headers: { Authorization: 'Bearer ' + this.settings.token },
        maxRedirects: 0,
        maxRetries: 0,
        timeout: 10000,
        data: { query, variables },
      })
      .catch(() => {
        throw new Error('Saleor request failed');
      });
    if (!response.ok()) throw new Error('Saleor transport failure');
    const result = await response.json().catch(() => null);
    if (
      !result?.data ||
      (result.errors != null && (!Array.isArray(result.errors) || result.errors.length))
    )
      throw new Error('Saleor GraphQL error');
    return result.data;
  }

  async preflight() {
    // A successful restricted query proves effective MANAGE_USERS for both token types.
    const result = await this.call(
      'query CheckAccess { customers(first:1) { edges { node { isStaff } } } }',
    );
    if (!Array.isArray(result.customers?.edges)) throw new Error('Invalid access response');
  }

  async lookup(key: { id: string } | { email: string }): Promise<Customer | null> {
    const query =
      'id' in key
        ? 'query ById($id: ID!) { user(id: $id) { ' + fields + ' } }'
        : 'query ByEmail($email: String!) { user(email: $email) { ' + fields + ' } }';
    const result = await this.call(query, key);
    return result.user === null ? null : customer(result.user);
  }

  async seed(input: Identity) {
    const result = await this.call(
      'mutation Seed($input: UserCreateInput!) { customerCreate(input:$input) { user { ' +
        fields +
        ' } errors { code } } }',
      { input },
    );
    return this.mutationResult(result.customerCreate);
  }

  async remove(id: string) {
    const result = await this.call(
      'mutation Cleanup($id: ID!) { customerDelete(id:$id) { user { ' +
        fields +
        ' } errors { code } } }',
      { id },
    );
    if (this.mutationResult(result.customerDelete).id !== id)
      throw new Error('Unexpected deletion response');
  }

  private mutationResult(payload: { user: Customer; errors: unknown[] }) {
    if (!Array.isArray(payload?.errors) || payload.errors.length)
      throw new Error('Saleor rejected mutation');
    return customer(payload.user);
  }
}
