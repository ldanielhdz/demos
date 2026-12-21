<!--
Sync Impact Report
Version change: unratified scaffold → 1.0.0 (initial adoption)
Modified or renamed principles: none
Added principles: I. External Saleor scope, II. Certification evidence,
III. Page objects, IV. Shared fixtures and test data, V. Independent suites
Added sections: Core Principles, Toolchain and browser coverage,
Test development and certification, Governance
Removed sections: none
Deferred items: none
-->

# Saleor Automated Test Framework Constitution

## Core Principles

### I. External Saleor scope

This project MUST validate the externally managed Saleor web application and its GraphQL
backend. Changes to Saleor source code or deployment are outside this project's scope.
Each test MUST trace to a Saleor feature specification in `/specs/` that describes the
user action and expected outcome. Framework documentation MUST live in `/docs/`.
All paths in this constitution are relative to the project root.

### II. Certification evidence

Certification MUST include web UI checks, GraphQL persistence checks and scenarios with
mocked API responses. Each provides distinct evidence.

- Exercise customer create, read, update and delete (CRUD) workflows through the UI and
  assert user-visible outcomes.
- Use direct GraphQL calls **only** for setup, persistence checks and cleanup. For example,
  after editing a customer in the UI, query that customer's ID to verify the saved change.
  Tests MUST NOT duplicate the full customer CRUD suite through GraphQL.
- Scope API mocks to the scenario and identify mocked responses in the test plan and
  results. A mocked error can demonstrate UI recovery but cannot prove backend persistence.

### III. Page objects

Page objects in `/pages/` MUST own UI locators and interactions. Test files MUST express
user actions through page object methods and assert outcomes through their public interfaces.
Raw selectors and inline locator definitions are prohibited in test files, including
generated tests. This keeps UI changes localized to the relevant page object.

### IV. Shared fixtures and test data

Shared Playwright fixtures in `/fixtures/` MUST provide authenticated pages, GraphQL access
and test-data cleanup. Store reusable authentication state in `playwright/.auth/` and
exclude it from version control. Each test MUST use an isolated browser context so that
reusing credentials cannot carry browser changes between tests.

Fixtures MUST track records owned by the test and clean them up even after a failed
assertion. Cleanup MUST leave unrelated records intact because the Saleor environment
is managed externally.

### V. Independent suites

Group tests by feature with `test.describe()`. Use suite-scoped `test.beforeEach()` and
`test.afterEach()` when cases share suite-specific setup or teardown. Each test MUST carry
at least one Playwright tag, `@acceptance` or `@regression`, directly or through its suite.

Every test MUST run independently, in any order and in parallel. A customer deletion test,
for example, MUST arrange its own customer even when the suite also tests customer creation.
This ensures that filtering by tag or rerunning a single failure preserves its preconditions.

## Toolchain and browser coverage

- Write framework code and tests in TypeScript using the latest Node.js LTS release and
  the latest stable Playwright release. Verify and record the versions used for certification.
- Certification MUST run the suite on Chromium, Microsoft Edge and Firefox. The Edge project
  MUST exercise the Edge browser. Record results separately for each browser.
- The Chromium project MUST support an opt-in 3G network profile. Document how to enable it
  and its latency and throughput settings in `/docs/`. Identify throttled runs in results
  so that reviewers can distinguish them from normal network runs.

## Test development and certification

1. Use the Playwright MCP planner to explore the feature and save the scenario plan under
   `/specs/`. Identify preconditions, expected UI outcomes, persistence checks and mocks
   where applicable.
2. Use the Playwright MCP generator to turn the plan into durable TypeScript tests under
   `/tests/`. Review generated code against the page object, fixture, isolation and tag rules.
3. Execute saved tests through the Playwright CLI (`npx playwright test`). Verify changed
   cases in isolation and run the required browser matrix for certification. Record the
   command, browser, network profile and outcome. An exploratory MCP session alone cannot
   establish certification.
4. Classify failures before repair. Use the Playwright healer for test design failures,
   review the changes and rerun affected tests through the CLI. Preserve the specified
   behavior and assertions. Report suspected Saleor defects and environment failures
   separately so that a test repair cannot conceal them.

## Governance

This constitution governs framework changes, feature plans and tests. During planning and
code review, contributors MUST check applicable principles and document any gaps.
Reviewers MUST verify traceability, test independence and the evidence supporting each
certification claim. Missing browser results MUST be reported as incomplete coverage.

Propose amendments in a reviewed change that explains the rationale, affected rules and
migration steps. A project maintainer MUST approve the amendment before adoption. Update
the version and last amended date while retaining the original ratification date.

Increment MAJOR for incompatible changes or removal of principles, MINOR for new
principles or materially expanded guidance, and PATCH for editorial clarifications
that preserve existing obligations.

**Version**: 1.0.0 | **Ratified**: 2026-12-20 | **Last Amended**: 2026-12-20
