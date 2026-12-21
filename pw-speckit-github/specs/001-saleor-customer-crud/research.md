# Research: Saleor Customer Management Test Framework

**Date**: 2026-12-20

## Decisions

### Runtime and dependency baseline

- **Decision**: Target Node.js 26.15.1, the current Active LTS release on the
  planning date, and Playwright Test 1.66.1, the current stable npm release.
  Keep the lockfile committed and set a Node engine range for the 26.x LTS line.
- **Rationale**: The constitution requires the latest Node.js LTS and Playwright.
  The project already locks Playwright Test 1.66.1; its version matches the
  registry's latest release. The local runtime is v24.22.3 and is not the latest
  LTS, so it must be upgraded before implementation validation.
- **Alternatives considered**: Keeping Node 24 was rejected because Node 26 is
  Active LTS. Adding a GraphQL SDK was rejected because Playwright already
  provides an HTTP request context and no additional client is needed.
- **Sources**:
  - [Node.js release schedule](https://nodejs.org/en/about/previous-releases)
  - [Playwright Test npm release](https://registry.npmjs.org/@playwright%2ftest/latest)

### Browser projects and concurrency

- **Decision**: Configure Playwright projects named `chromium`, `edge`, and
  `firefox`; Edge uses the branded `msedge` channel. Set `workers: 2` in the
  top-level config and run selected projects in one CLI process. Do not fan
  browser projects out into concurrent independent CI jobs.
- **Rationale**: Playwright projects support multiple browsers and branded
  Edge. The runner's worker limit bounds parallel test execution across
  projects in that invocation. One process avoids separate browser jobs
  multiplying the configured limit.
- **Alternatives considered**: Keeping the current WebKit project was rejected
  because the required matrix names Edge. Leaving the worker count unspecified
  was rejected because local defaults may exceed the Saleor limit. Running a
  separate parallel job for each browser was rejected because the aggregate
  concurrency would exceed two.
- **Sources**:
  - [Playwright projects and browser channels](https://playwright.dev/docs/test-projects)
  - [Playwright browser installation and Edge](https://playwright.dev/docs/browsers#google-chrome--microsoft-edge)
  - [Playwright worker parallelism](https://playwright.dev/docs/test-parallel)
  - [Playwright configuration](https://playwright.dev/docs/test-configuration)

### Chromium 3G profile

- **Decision**: Apply a deterministic project-defined Fast 3G profile to the
  Chromium project using a Chromium DevTools Protocol session. Use 1,600 kbps
  download, 750 kbps upload, and 150 ms latency. Do not apply this profile to
  Edge or Firefox.
- **Rationale**: The constitution requires Chromium network throttling. A
  named profile with fixed parameters is repeatable and avoids changing
  external machine-wide browser settings. CDP is Chromium-specific and
  Playwright exposes a CDP session API.
- **Alternatives considered**: Delaying intercepted routes was rejected as a
  substitute because it does not model bandwidth constraints. Using one CDP
  fixture for all Chromium-based projects was rejected because only the
  Chromium project is required to be throttled.
- **Sources**:
  - [Playwright CDPSession](https://playwright.dev/docs/api/class-cdpsession)
  - [Chrome DevTools network throttling](https://developer.chrome.com/docs/devtools/network/reference/#throttling)
  - [Chrome DevTools custom throttling profiles](https://developer.chrome.com/docs/devtools/settings/throttling)

### Authentication state and evidence

- **Decision**: Authenticate through a setup test and save reusable storage
  state under `playwright/.auth/`. Keep state, reports, traces, and screenshots
  local; capture traces and screenshots on failure and publish HTML plus
  terminal results.
- **Rationale**: Playwright recommends the `.auth` directory and warns that
  stored state can impersonate the account. The project already ignores auth,
  test-result, and report directories. Reports need browser and failure
  evidence for investigation without exposing credentials.
- **Alternatives considered**: Logging in in every test was rejected as slower
  and repetitive. Committing reusable state was rejected as a credential leak.
  Capturing traces only on retry was rejected because local runs currently
  have no retry and would lose first-failure evidence.
- **Sources**:
  - [Playwright authentication](https://playwright.dev/docs/auth)
  - [Playwright reporters](https://playwright.dev/docs/test-reporters)

### Saleor fixture and GraphQL boundary

- **Decision**: Use Playwright's request context for a typed GraphQL fixture.
  Limit operations to `me` permission preflight, `customerCreate` for setup,
  `customers`/`user` queries for persistence checks, and `customerDelete` for
  cleanup. Perform customer create/read/update/delete certification through
  the Dashboard.
- **Rationale**: Saleor documents that customer operations target non-staff
  User records and require `MANAGE_USERS`. Staff-created customers need no
  password immediately. Supplying both `redirectUrl` and `channel` to
  `customerCreate` can trigger a password-setup email, so fixture creation
  omits them. The `customers` query supports persistence verification, while
  the UI remains the source of CRUD behavior. Although Saleor documents that
  deleting a customer does not remove orders, order-retention testing is
  deferred because finalized-order test data has no defined cleanup path.
- **Alternatives considered**: Implementing the full CRUD suite through
  GraphQL was rejected by the constitution. Using the currently configured
  non-staff API token was rejected because it has neither staff status nor
  `MANAGE_USERS`. Adding an Orders suite or leaving persistent test orders was
  rejected; the order-retention fact remains documented but is not automated
  in this phase.
- **Sources**:
  - [Saleor Customer Management](https://docs.saleor.io/developer/users/customer-management)
  - [customerCreate](https://docs.saleor.io/api-reference/users/mutations/customer-create)
  - [customerDelete](https://docs.saleor.io/api-reference/users/mutations/customer-delete)
  - [customers query](https://docs.saleor.io/api-reference/users/queries/customers)
  - [user query](https://docs.saleor.io/api-reference/users/queries/user)
  - [me query](https://docs.saleor.io/api-reference/users/queries/me)
  - [UserCreateInput](https://docs.saleor.io/api-reference/users/inputs/user-create-input)

### Test design and reporting workflow

- **Decision**: Use MCP planner/generator for initial exploration and test
  drafts, the healer only for failures identified as test-design issues, and
  Playwright CLI for durable runs. Tests use metadata tags and page-object
  methods; fixtures own GraphQL setup and cleanup.
- **Rationale**: This matches the user requirements and constitution. Playwright
  supports tag filtering with `--grep`, browser selection with `--project`,
  projects in reports, and per-test isolation.
- **Alternatives considered**: Direct locator code in test files was rejected
  by the constitution. Treating every product failure as a test-design issue
  was rejected; the healer is used only after diagnosing a test-design failure.
- **Sources**:
  - [Playwright test projects](https://playwright.dev/docs/test-projects)
  - [Playwright test isolation and parallelism](https://playwright.dev/docs/test-parallel)
  - [Playwright network mocking](https://playwright.dev/docs/network)

## Resolved Risks and Preconditions

- The local Node runtime must be upgraded to Node 26 LTS before type checking or
  Playwright execution.
- Use the authenticated Dashboard session to obtain GraphQL access; do not
  require the standalone API token to be staff-authorized.
- If the session permission preflight fails, stop before creating or deleting
  any Saleor data and report the missing permission without logging tokens.
- Order-history retention remains documented behavior but is not automated in
  this phase because finalized orders have no defined repeatable cleanup path.
