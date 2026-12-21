import type { APIRequestContext } from '@playwright/test';

export interface SaleorUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isStaff: boolean;
}

export interface CustomerProfile {
  email: string;
  firstName: string;
  lastName: string;
}

interface GraphQLError {
  message: string;
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: GraphQLError[];
}

interface PermissionCheckData {
  me: {
    isStaff: boolean;
    userPermissions: Array<{ code: string }>;
  } | null;
}

interface TokenRefreshData {
  tokenRefresh: {
    errors: GraphQLError[];
    token: string | null;
  };
}

interface CustomerCreateData {
  customerCreate: {
    errors: GraphQLError[];
    user: SaleorUser | null;
  };
}

interface CustomerSearchData {
  customers: {
    edges: Array<{ node: SaleorUser }>;
  };
}

interface CustomerDeleteData {
  customerDelete: {
    errors: GraphQLError[];
    user: Pick<SaleorUser, 'id'> | null;
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseGraphQLResponse<T>(value: unknown): GraphQLResponse<T> {
  if (!isRecord(value) || (!('data' in value) && !('errors' in value))) {
    throw new Error('Saleor GraphQL returned an invalid response.');
  }

  return value as GraphQLResponse<T>;
}

export class SaleorGraphql {
  private readonly endpoint: string;
  private accessToken: string | undefined;

  constructor(
    private readonly request: APIRequestContext,
    private readonly refreshToken: string,
    endpoint = process.env.SALEOR_GRAPHQL_URL,
  ) {
    if (!endpoint) {
      throw new Error('Missing required environment variable SALEOR_GRAPHQL_URL.');
    }

    if (!refreshToken) {
      throw new Error('The authenticated Saleor Dashboard session has no refresh token.');
    }

    this.endpoint = endpoint;
  }

  async assertCanManageUsers(): Promise<void> {
    const data = await this.execute<PermissionCheckData>(
      `query RunnerPermissionCheck {
        me {
          isStaff
          userPermissions {
            code
          }
        }
      }`,
    );

    if (!data.me?.isStaff) {
      throw new Error('The authenticated Saleor Dashboard user must be a staff user.');
    }

    if (!data.me.userPermissions.some(({ code }) => code === 'MANAGE_USERS')) {
      throw new Error('The authenticated Saleor Dashboard user lacks the MANAGE_USERS permission.');
    }
  }

  async createCustomer(profile: CustomerProfile): Promise<SaleorUser> {
    const data = await this.execute<CustomerCreateData>(
      `mutation CreateTestCustomer($input: UserCreateInput!) {
        customerCreate(input: $input) {
          errors {
            message
          }
          user {
            id
            email
            firstName
            lastName
            isStaff
          }
        }
      }`,
      { input: profile },
    );

    const result = data.customerCreate;
    if (result.errors.length > 0) {
      throw new Error(`Saleor customer creation failed: ${this.formatErrors(result.errors)}`);
    }

    if (!result.user) {
      throw new Error('Saleor customer creation returned no user.');
    }

    if (result.user.isStaff) {
      throw new Error('Saleor created a staff user where a customer was expected.');
    }

    return result.user;
  }

  async findCustomerByEmail(email: string): Promise<SaleorUser | null> {
    const data = await this.execute<CustomerSearchData>(
      `query FindTestCustomer($search: String!) {
        customers(search: $search, first: 100) {
          edges {
            node {
              id
              email
              firstName
              lastName
              isStaff
            }
          }
        }
      }`,
      { search: email },
    );

    const exactMatches = data.customers.edges
      .map(({ node }) => node)
      .filter((user) => user.email.toLowerCase() === email.toLowerCase());

    if (exactMatches.length > 1) {
      throw new Error('Saleor returned multiple customers for a unique test email.');
    }

    return exactMatches[0] ?? null;
  }

  async deleteCustomer(id: string): Promise<void> {
    const data = await this.execute<CustomerDeleteData>(
      `mutation DeleteTestCustomer($id: ID!) {
        customerDelete(id: $id) {
          errors {
            message
          }
          user {
            id
          }
        }
      }`,
      { id },
    );

    const result = data.customerDelete;
    if (result.errors.length > 0) {
      throw new Error(`Saleor customer cleanup failed: ${this.formatErrors(result.errors)}`);
    }

    if (!result.user || result.user.id !== id) {
      throw new Error('Saleor did not confirm deletion of the registered test customer.');
    }
  }

  private async execute<T>(
    query: string,
    variables?: Record<string, unknown>,
  ): Promise<T> {
    const token = await this.getAccessToken();
    const response = await this.request.post(this.endpoint, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      data: { query, variables },
    });

    if (!response.ok()) {
      throw new Error(`Saleor GraphQL request failed with HTTP ${response.status()}.`);
    }

    const payload: unknown = await response.json();
    const result = parseGraphQLResponse<T>(payload);

    if (result.errors?.length) {
      throw new Error(`Saleor GraphQL operation failed: ${this.formatErrors(result.errors)}`);
    }

    if (result.data === undefined) {
      throw new Error('Saleor GraphQL returned no data.');
    }

    return result.data;
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken) {
      return this.accessToken;
    }

    const response = await this.request.post(this.endpoint, {
      data: {
        query: `mutation RefreshDashboardSession($refreshToken: String!) {
          tokenRefresh(refreshToken: $refreshToken) {
            errors {
              message
            }
            token
          }
        }`,
        variables: { refreshToken: this.refreshToken },
      },
    });

    if (!response.ok()) {
      throw new Error(`Saleor Dashboard session refresh failed with HTTP ${response.status()}.`);
    }

    const payload: unknown = await response.json();
    const result = parseGraphQLResponse<TokenRefreshData>(payload);

    if (result.errors?.length) {
      throw new Error(`Saleor Dashboard session refresh failed: ${this.formatErrors(result.errors)}`);
    }

    if (!result.data) {
      throw new Error('Saleor Dashboard session refresh returned no data.');
    }

    const refreshResult = result.data.tokenRefresh;
    if (refreshResult.errors.length > 0) {
      throw new Error(`Saleor Dashboard session refresh failed: ${this.formatErrors(refreshResult.errors)}`);
    }

    if (!refreshResult.token) {
      throw new Error('Saleor Dashboard session refresh returned no access token.');
    }

    this.accessToken = refreshResult.token;
    return this.accessToken;
  }

  private formatErrors(errors: GraphQLError[]): string {
    return errors
      .map(({ message }) => {
        let redacted = message.replaceAll(this.refreshToken, '[redacted]');
        if (this.accessToken) {
          redacted = redacted.replaceAll(this.accessToken, '[redacted]');
        }
        return redacted;
      })
      .join('; ');
  }
}
