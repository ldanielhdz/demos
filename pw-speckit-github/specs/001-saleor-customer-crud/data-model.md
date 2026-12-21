# Data Model: Saleor Customer Management Test Framework

The framework owns no application database. Saleor is the source of truth for
customer records; the runner keeps only per-test identifiers and local
diagnostic artifacts.

## Entities

### Saleor User

Represents either a staff account or a customer account in Saleor.

| Field | Meaning | Validation |
|---|---|---|
| `id` | Saleor identity used by setup and cleanup | Opaque; keep only for the current test |
| `email` | Customer lookup and login identifier | Unique for each synthetic test customer |
| `firstName` | Customer profile given name | Compare with the Dashboard value after create/update |
| `lastName` | Customer profile family name | Compare with the Dashboard value after create/update |
| `isStaff` | Distinguishes staff from customer users | Must be `false` for every customer in this scope |

### Test Runner Identity

The staff identity used to authenticate and access Saleor for the current run.

| Field | Meaning | Validation |
|---|---|---|
| `isStaff` | Confirms the identity is a staff account | Must be `true` before any customer fixture runs |
| `userPermissions` | Permission codes returned by Saleor | Must include `MANAGE_USERS` |

### Test-Owned Customer

A Saleor User created by a test or its fixture. It is not shared across tests.

| Field | Meaning | Validation |
|---|---|---|
| `ownerTestId` | Playwright test identifier that owns the record | Must identify the current test |
| `email` | Unique synthetic email used to find the test record | Include a run/test-specific suffix; never use a real customer email |
| `saleorUserId` | Saleor ID returned when setup or UI creation succeeds | Register immediately for cleanup |
| `lifecycleState` | State tracked by the scenario | `prepared`, `created`, `updated`, `deleted`, or `cleaned` |
| `isStaff` | User classification | Must remain `false` |

### Certification Result

One result for one test in one browser project.

| Field | Meaning |
|---|---|
| `suite` | `User` or `Customer Management` |
| `tag` | `@acceptance` or `@regression` |
| `browserProject` | `chromium`, `edge`, or `firefox` |
| `testId` | Stable runner test identifier |
| `outcome` | Passed, failed, skipped, or interrupted |
| `failureEvidence` | Error context and failure-only trace/screenshot when present |

## Relationships and Lifecycle

- Saleor documentation states that deleting a customer does not delete related
  orders; that behavior is not automatically exercised in this phase.
- Each test owns zero or one primary customer.
- UI create tests create through the Dashboard, then verify the resulting
  User through an allowed persistence query.
- Read, update, and delete tests seed their own customer through
  `customerCreate`; the requested behavior is exercised through the Dashboard.
- The cleanup fixture deletes only registered test-owned customers. A
  successful UI deletion is verified as absent before cleanup is considered
  complete. Cleanup errors are reported as failures, not swallowed.
- A test never depends on a customer created by an earlier test.
