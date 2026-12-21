# Saleor Customer Management Test Framework

This repository certifies a running, non-production Saleor Dashboard and its
GraphQL API. It does not contain or modify Saleor application code. The current
phase covers the Saleor User component as it relates to customer identity and
the separate Customer Management suite.

## Prerequisites

- Node.js 26 LTS and the versions recorded in `package-lock.json`.
- A non-production Saleor environment and Microsoft Edge installed locally.
- `.env` values for `SALEOR_DASHBOARD_URL`, `SALEOR_USERNAME`,
  `SALEOR_PASSWORD`, and `SALEOR_GRAPHQL_URL`. Start from `.env.example`;
  never commit `.env` or paste credential values into test output.
- The Dashboard login must authenticate a staff user with `MANAGE_USERS`.
  GraphQL fixtures refresh the authenticated Dashboard session and check this
  permission before customer operations; a separate `SALEOR_API_TOKEN` is not
  required.

Install dependencies and browsers:

```powershell
npm ci
npx playwright install chromium firefox
```

The `edge` project uses the installed Microsoft Edge stable channel (`msedge`).
If Edge is not installed, review Playwright's global-install notice before
running `npx playwright install msedge`.

## Running Tests

List cases without contacting Saleor and type-check the framework:

```powershell
npm run test:list
npm run typecheck
```

Run a tagged suite across the browser matrix in one process. The configuration
enforces a maximum of two workers, including when a CLI override attempts to
request more:

```powershell
npm run test:acceptance -- --project=chromium --project=edge --project=firefox
npm run test:regression -- --project=chromium --project=edge --project=firefox
```

To narrow an investigation to one project, add one `--project` option. Do not
launch separate browser commands concurrently against the same Saleor
environment.

The independent suites are named `User` and `Customer Management` using
`test.describe()`. Every scenario carries `@acceptance` or `@regression` and
uses test-owned synthetic customer data. A test does not rely on data from a
previous test.

## Test Boundaries

- Dashboard behavior is exercised through page objects in `pages/`. Test files
  call page-object methods and do not contain raw selectors or Playwright
  locator calls.
- Shared fixtures in `fixtures/` provide authenticated pages, GraphQL access,
  test-owned customer lifecycle/cleanup, and the controlled customer-service
  mock.
- GraphQL is limited to the Dashboard-session permission preflight, independent
  test-data setup, persisted-state checks, and exact-ID cleanup. Customer
  create/read/update/delete certification remains Dashboard-driven.
- Only the error-handling scenario mocks the customer API. It does not replace
  the live Dashboard CRUD scenarios.
- Each test registers its synthetic customer for cleanup. Cleanup verifies
  absence before considering the fixture complete and reports errors instead
  of suppressing them.
- Order-history retention is documented Saleor behavior but is not automated
  in this phase because finalized test orders lack a repeatable cleanup path.

## Browser and Failure Evidence

The `chromium`, `edge`, and `firefox` projects run without throttling by default.
Set `PW_FAST_3G=1` to enable Fast 3G for Chromium only (1,600 kbps down,
750 kbps up, 150 ms latency). Runs use terminal and HTML reporting.
Failures retain a trace and screenshot under `test-results/`; the HTML report
is written to `playwright-report/`.

Authentication storage is written to `playwright/.auth/user.json`. These
directories and all run artifacts are ignored by Git. Never publish or commit
storage state, credentials, or session tokens.

## Test Authoring Workflow

Use the Playwright MCP planner to explore and organize initial scenarios, then
the MCP generator to draft tests into the durable files under `tests/`.
Diagnose failures first; use the Playwright healer for test-design failures,
not for valid Saleor product failures. Run durable scenarios and investigations
through the Playwright CLI.
