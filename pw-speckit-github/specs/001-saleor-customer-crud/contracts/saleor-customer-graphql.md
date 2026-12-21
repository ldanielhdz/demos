# Saleor Customer GraphQL Contract

This is the framework's consumed setup and verification contract, not a second
customer CRUD interface. Dashboard page objects perform customer CRUD. The
GraphQL fixture may only perform the permission preflight, test-data setup,
persistence checks, and cleanup described below.

## Transport and Authorization

- Send POST requests to the configured Saleor GraphQL endpoint.
- Obtain a refresh token from the authenticated Dashboard session and use
  Saleor's `tokenRefresh` mutation to derive the short-lived Bearer token for
  GraphQL requests. Do not require `SALEOR_API_TOKEN`.
- Never print session or access tokens or include them in reports, traces, or
  error messages.
- Fail the run before any data mutation if the request fails, returns GraphQL
  errors, or the authenticated identity lacks the required permission.

## Allowed Operations

### Permission preflight

```graphql
query RunnerPermissionCheck {
  me {
    isStaff
    userPermissions {
      code
    }
  }
}
```

Require `isStaff: true` and `MANAGE_USERS` for the authenticated Dashboard
identity before customer fixtures run.

### Test-data setup

```graphql
mutation CreateTestCustomer($input: UserCreateInput!) {
  customerCreate(input: $input) {
    errors {
      field
      code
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
}
```

Use only for independently seeded test records, such as a customer required by
a read, update, or delete scenario. Use a unique synthetic email. Do not supply
`redirectUrl` or `channel`; they are not needed for test setup and can enable a
password-setup email when the relevant plugin is configured.

### Persistence checks

Use the Saleor `customers` query to find a synthetic account by its unique
email, and compare the returned ID, profile fields, and `isStaff: false` to the
scenario's expected state. Require exactly one match before a change and no
match after a successful customer deletion.

### Test-data cleanup

```graphql
mutation DeleteTestCustomer($id: ID!) {
  customerDelete(id: $id) {
    errors {
      field
      code
      message
    }
    user {
      id
    }
  }
}
```

Call only for the exact customer ID registered by the current test's setup
fixture. Do not issue a delete based on a broad search result. If the UI delete
scenario already removed the customer, verify its absence and mark cleanup
complete without issuing a second delete. Any GraphQL or cleanup error must be
surfaced.

## Prohibited Use

- Do not use `customerUpdate` or other GraphQL mutations to execute customer
  CRUD scenarios; update and all user-facing create/read/update/delete behavior
  belongs to the Dashboard.
- Do not use GraphQL to create or alter customer records outside the current
  test's setup data.
- Do not use production customer identifiers or real customer details.
- Saleor documents that deleting a customer does not delete related orders.
  Order-history retention is not automatically tested in this phase because a
  repeatable finalized-order cleanup path is not defined.

## Source References

- [Customer management and permissions](https://docs.saleor.io/developer/users/customer-management)
- [customerCreate](https://docs.saleor.io/api-reference/users/mutations/customer-create)
- [customerDelete](https://docs.saleor.io/api-reference/users/mutations/customer-delete)
- [customers query](https://docs.saleor.io/api-reference/users/queries/customers)
- [user query](https://docs.saleor.io/api-reference/users/queries/user)
- [me query](https://docs.saleor.io/api-reference/users/queries/me)
