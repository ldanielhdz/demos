# Implementation Plan: Saleor Customer Management Test Framework

**Branch**: `main` (feature ref: `001-saleor-customer-crud`) | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

Build a TypeScript Playwright Test harness that certifies Saleor customer CRUD
through the Dashboard, with separate User and Customer Management suites.
Shared fixtures own authentication, permission preflight, GraphQL setup and
cleanup, and per-test customer data. A single runner process covers selected
browser projects with a strict two-worker ceiling; reports identify failures
by test and browser and retain evidence for investigation.

## Technical Context

**Language/Version**: TypeScript 7.1.2; Node.js 26.15.1 LTS target as of 2026-12-20. The current local runtime is v24.22.3 and must be upgraded before implementation validation.

**Primary Dependencies**: `@playwright/test` 1.66.1 (latest stable and already locked), TypeScript 7.1.2, `dotenv` 18.0.10, and `@types/node` 26.6.12. Use Playwright's built-in request context for GraphQL; no additional GraphQL client is required.

**Storage**: No framework-owned database. Customer test data lives temporarily in the external Saleor instance. Auth state is stored in ignored `playwright/.auth/`; reports and traces are local run artifacts.

**Testing**: Playwright Test CLI, TypeScript strict type checking, and focused fixture checks. Run `@acceptance` and `@regression` selections by browser project.

**Target Platform**: Windows test runner and compatible CI runners connecting to the external Saleor Dashboard and GraphQL endpoint configured locally.

**Project Type**: External-system end-to-end and integration test framework.

**Performance Goals**: Never exceed two concurrent Playwright test workers in one supported run. No Saleor response-time service-level objective is introduced.

**Constraints**: Use only test-owned synthetic customers and require the authenticated Dashboard user to have `MANAGE_USERS` for customer setup and cleanup. Derive GraphQL authorization from the Dashboard session; do not require a privileged API token. Keep GraphQL to setup, persistence checks, and cleanup. All browser interactions in page objects; no raw selectors in test files. Chromium uses a named Fast 3G profile. Secrets and authentication state stay out of version control and reports.

**Scale/Scope**: Two suites (`User` and `Customer Management`), four customer lifecycle operations plus identity and mocked-error scenarios, and three browser projects (Chromium, Edge, Firefox). Other Saleor core components are future scope.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-Design Gate

- **PASS - External-system boundary**: Tests target Saleor only and mutate only test-owned data; no Saleor source or service changes are planned.
- **PASS - Page-object boundary**: Dashboard interactions and locators belong in `pages/`; test files use page-object methods and shared fixtures.
- **PASS - GraphQL boundary**: GraphQL is limited to setup, persisted-state checks, and cleanup. Customer update and the main CRUD workflows remain Dashboard-driven. A deterministic API mock is separate from live CRUD.
- **PASS - Isolation and organization**: Each test creates or seeds its own data, cleans it up, uses a required tag, and is grouped with `test.describe()` and applicable `beforeEach()`/`afterEach()` hooks.
- **PASS - Runtime and browser matrix**: Design targets the latest LTS Node.js and stable Playwright, and includes Chromium, Microsoft Edge, Firefox, and Chromium-only 3G throttling.
- **PASS - Documentation and workflow**: The framework guide is planned under `docs/`; MCP planner/generator and healer-on-test-design-failure are part of authoring, with durable runs through the CLI.
- **Execution readiness**: The current standalone GraphQL token is non-staff and lacks `MANAGE_USERS`, so it is not used. The framework obtains GraphQL authorization from the authenticated Dashboard session and checks that identity before tests mutate data.

### Post-Design Gate

- **PASS**: The design preserves all five core principles, governance requirements, and required directory boundaries. The test runner is capped at two workers, browser execution is kept in one Playwright process, and tests fail fast on insufficient permissions.
- **Pre-implementation prerequisites**: Upgrade the local runtime from Node v24.22.3 to Node v26 LTS and use Dashboard credentials for a staff account with `MANAGE_USERS`.

## Project Structure

### Documentation (this feature)

```text
specs/001-saleor-customer-crud/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    └── saleor-customer-graphql.md
```

### Source Code (repository root)

```text
playwright.config.ts
pages/
├── auth/
│   └── login.page.ts
└── customers/
    ├── customer-list.page.ts
    └── customer-details.page.ts
fixtures/
├── index.ts
├── saleor-graphql.ts
└── customer-test-data.ts
playwright/
└── .auth/                         # Reusable state; already gitignored
tests/
├── auth.setup.ts
├── user/
│   └── user-component.spec.ts
└── customer-management/
    └── customer-crud.spec.ts
docs/
└── test-framework.md
test-results/                      # Run output; already gitignored
playwright-report/                 # HTML report; already gitignored
```

**Structure Decision**: Keep feature requirements and design artifacts under
`specs/`, page objects under `pages/`, and reusable auth/API/test-data fixtures
under `fixtures/`. Keep browser auth state under `playwright/.auth/`, tests
under the existing `tests/` root, and framework guidance under `docs/`. Replace
or remove the current empty `tests/seed.spec.ts` placeholder so it is not
mistaken for a durable test.
