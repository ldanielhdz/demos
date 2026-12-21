<!--
Sync Impact Report
Version change: none → 1.0.0 (initial adoption)
Modified principles:
- Principle 1 placeholder → I. External-System Certification
- Principle 2 placeholder → II. Page-Object UI Boundaries
- Principle 3 placeholder → III. GraphQL and API Test Boundaries
- Principle 4 placeholder → IV. Independent, Repeatable Tests
- Principle 5 placeholder → V. Supported Browser and Runtime Matrix
Added sections: Additional Constraints; Development Workflow
Removed sections: none
Deferred items: Confirm the original ratification date.
-->

# Saleor Automated Test Framework Constitution

## Core Principles

### I. External-System Certification
This framework certifies the Saleor web application and its backing GraphQL
service, which are external systems not managed by this project. Tests MUST
validate observable Saleor behavior without modifying or taking ownership of
the system under test. Certification MUST include web-page validation, GraphQL
validation where appropriate, and mocked-API scenarios.

### II. Page-Object UI Boundaries
Feature specifications MUST be stored in `specs/`; page objects MUST be stored
in `pages/`. UI tests MUST use page-object locators and interactions. Test files
MUST NOT contain raw selectors or call Playwright locator APIs directly; selector
details and UI interactions belong in page objects.

### III. GraphQL and API Test Boundaries
Shared fixtures MUST be stored in `fixtures/` and provide authenticated pages,
GraphQL access, and test-data cleanup. GraphQL MUST be used only for test setup,
persistence checks, and cleanup. Tests MUST NOT duplicate the full customer CRUD
suite through GraphQL; customer workflows are certified through the web
application. API mocks MUST be used for deterministic mocked-API scenarios, not
as substitutes for checks of live Saleor behavior.

### IV. Independent, Repeatable Tests
Every test MUST run independently and MUST NOT depend on state created by an
earlier test. Tests MUST establish their own prerequisites and clean up their
own data, including after failures. Reusable authentication state MUST be
stored under `playwright/.auth/`. Tests MUST carry at least one of the
`@acceptance` or `@regression` tags. Suites MUST use `test.describe()` to group
related tests and MUST use `beforeEach()` and `afterEach()` when suite-level
setup or cleanup applies.

### V. Supported Browser and Runtime Matrix
The certification matrix MUST include Chromium, Microsoft Edge, and Firefox.
The Chromium project MUST include a 3G network-throttling configuration.
Framework maintenance MUST target the latest Node.js LTS release and the latest
stable Playwright release compatible with it. Dependency versions MUST be
recorded in the package manifest and lockfile so test runs remain reproducible.

## Additional Constraints

- Framework documentation MUST be maintained in `docs/`.
- Specifications, page objects, shared fixtures, and reusable authentication
  state MUST remain in their designated directories: `specs/`, `pages/`,
  `fixtures/`, and `playwright/.auth/`, respectively.
- Saleor is the external system under test; framework changes MUST NOT imply
  ownership of Saleor application or service code.

## Development Workflow

- Generate test plans and tests through the Playwright MCP planner/generator
  workflow. Execute durable tests through the Playwright CLI.
- Use the Playwright healer to diagnose and resolve test-design failures;
  preserve the specified behavior and correct the test design rather than
  weakening valid certification expectations.
- Review every test for independent setup and cleanup, required tagging,
  correct use of page objects, and appropriate choice of UI, GraphQL, or mocked
  API validation before it is accepted.

## Governance

This constitution governs framework specifications, test design, implementation,
and review. Amendments MUST be reviewed and documented in the constitution.
Versioning follows semantic versioning: MAJOR for backward-incompatible
governance changes, MINOR for new principles or material expansions, and PATCH
for clarifications or non-semantic refinements. Every change MUST update the
version and last-amended date. The original ratification date is currently
unknown and MUST be confirmed by the project owner. Pull requests and test
reviews MUST check compliance with these principles; deviations MUST be
documented and approved as part of the change.

**Version**: 1.0.0 | **Ratified**: 2026-12-20 | **Last Amended**: 2026-12-20
