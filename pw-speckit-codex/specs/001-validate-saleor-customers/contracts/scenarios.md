# Scenario catalog and test interface

Each row is a separate Playwright test. Use the stable ID in its title and reference
the [specification](../spec.md) story and scenario. All rows carry `@regression`.
Rows marked A also carry `@acceptance`. Only CM-08 uses simulated evidence.

| ID | Story | A | Independent setup | Dashboard action and required evidence |
| --- | --- | --- | --- | --- |
| US-01 | 1.1 | Yes | Empty context, valid staff | Sign in and open Customers. List or empty state, search and create controls are available. |
| CM-01 | 2.1 | Yes | Unused synthetic identity | Create, search and reopen. Exactly one match agrees with the stored non-staff ID, name and email. |
| CM-02 | 1.2 | Yes | Owned customer | Find by exact email and open. Compare displayed name and email to the prepared record. |
| CM-03 | 2.2 | Yes | Owned customer | Change surname, save and reopen. Verify updated stored value with original ID and email. |
| CM-04 | 2.3 | Yes | Owned customer | Confirm removal. Successful search has no match and authorized ID lookup confirms absence. |
| CM-05 | 1.3 | No | Unused email | Search, wait for successful completion and verify no match. A failed request fails verification. |
| CM-06 | 2.4 | No | Owned customer | Attempt duplicate creation. Verify visible rejection and one unchanged original. |
| CM-07 | 2.5 | No | Owned customer | Cancel deletion. Reopen and compare original identity and values. |
| CM-08 | 2.6 | No | Owned customer and scoped rejection | Edit and save. Verify one intercepted update, visible failure and no success indication. |

## Suite and fixture boundaries

Use `test.describe('User')` for the access case and a nested
`test.describe('Customer Management')` under User for CM cases. The [CLI paths](runner.md)
select either scope. Use suite hooks only for repeated local arrangements. Keep shared
admission, authorization, cleanup and reporting in fixtures. No case depends on US-01.

The sign-in page exposes sign-in and access status. The customer list exposes opening,
search completion, exact matches and starting creation. The customer editor exposes
identity, save, reopen, errors, delete and cancel. Tests use these public surfaces
with retrying assertions. No selectors, direct browser interactions or sleeps in tests.

Story 1.4 and stories 3–4 are framework validation scenarios. Exercise them via controlled
diagnostics in the [quickstart](../quickstart.md), outside the Saleor certification counts.
A denied precondition is a blocked result for a real case, never a successful CRUD check.

## MCP discovery notes

- Search customers triggers ListCustomers. Wait for the successful response for the
  synthetic address and the matching rendered cell or explicit empty state. The list
  uses Glide canvas rendering with a separate accessible cell tree.
- Sign-in uses the email field name. A fresh staff session exposes Create customer.
  Customer details expose first name, last name and email. Confirm the exact email
  before editing or deleting. The menu uses Delete user, then Back or Delete.
- An owned surname change issued UpdateCustomer with id and input. Scope the CM-08
  error to that ID and the customerUpdate response. Planner data was cleaned up.
