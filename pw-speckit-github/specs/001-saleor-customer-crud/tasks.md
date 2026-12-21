---

description: "Implementation tasks for the Saleor customer-management test framework"
---

# Tasks: Saleor Customer Management Test Framework

**Input**: Design documents from `specs/001-saleor-customer-crud/`

**Prerequisites**: `plan.md` and `spec.md`; also `research.md`, `data-model.md`, `contracts/`, and `quickstart.md`

**Tests**: The framework's Playwright scenarios are product deliverables required by the specification. They certify the external Saleor application; they are not unit tests for an application owned by this repository.

**Organization**: Tasks are grouped by the four P1 user stories. Each story's scenarios use independent test-owned customers and can be selected and run without relying on another story's data.

## Phase 1: Setup

**Purpose**: Align the project toolchain and remove the starter test placeholder.

- [X] T001 [P] Declare the Node.js 26.x engine, preserve the planned locked Playwright/TypeScript dependencies, and add acceptance, regression, typecheck, and list scripts in `package.json` and `package-lock.json`.
- [X] T002 [P] Enable strict TypeScript checking for the Playwright configuration, fixtures, page objects, and tests in `tsconfig.json`.
- [X] T003 [P] Remove the empty starter test so it cannot be mistaken for durable coverage in `tests/seed.spec.ts`.

**Checkpoint**: Package scripts and type-checking are ready; no placeholder test remains.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement shared runner, authentication, page-object, and Saleor data foundations required by every story.

- [X] T004 [P] Load local environment configuration without logging secrets; configure Chromium, Microsoft Edge (`msedge`), and Firefox projects, the two-worker ceiling, authentication setup dependency, HTML/list reporting, and failure-only trace/screenshot evidence in `playwright.config.ts`; enforce the worker ceiling in `tests/global-setup.ts` and validate Dashboard-session GraphQL authorization before customer operations in `fixtures/index.ts`; map reported `Certification Result.browserProject`, `Certification Result.outcome`, and `Certification Result.failureEvidence` to their definitions in `specs/001-saleor-customer-crud/data-model.md`.
- [X] T005 [P] Implement the typed GraphQL request client using the authenticated Dashboard refresh session, staff/`MANAGE_USERS` preflight, allowed setup and persistence queries, and exact-ID cleanup operations in `fixtures/saleor-graphql.ts`; use the canonical definitions of `Saleor User.id`, `Saleor User.email`, `Saleor User.firstName`, `Saleor User.lastName`, `Saleor User.isStaff`, `Test Runner Identity.isStaff`, and `Test Runner Identity.userPermissions` in `specs/001-saleor-customer-crud/data-model.md` and the operation limits in `specs/001-saleor-customer-crud/contracts/saleor-customer-graphql.md`.
- [X] T006 [P] Implement the Dashboard login page object's locators and login interactions without placing UI selectors in tests in `pages/auth/login.page.ts`.
- [X] T007 Create the Playwright authentication setup that reads the local Saleor credentials, saves reusable storage state under `playwright/.auth/`, and never logs credentials or token values in `tests/auth.setup.ts`.
- [X] T008 [P] Implement customer-list page-object interactions for opening the list, creating a customer, searching, and observing empty/error states in `pages/customers/customer-list.page.ts`.
- [X] T009 [P] Implement customer-detail page-object interactions for verifying and editing details, and cancelling or confirming deletion in `pages/customers/customer-details.page.ts`.
- [X] T010 Implement per-test customer ownership, unique synthetic data, lifecycle tracking, registration, and failure-safe cleanup in `fixtures/customer-test-data.ts`; follow the canonical definitions of `Test-Owned Customer.ownerTestId`, `Test-Owned Customer.email`, `Test-Owned Customer.saleorUserId`, `Test-Owned Customer.lifecycleState`, and `Test-Owned Customer.isStaff` in `specs/001-saleor-customer-crud/data-model.md`.
- [X] T011 Compose authenticated-page, GraphQL, and customer-data fixtures and expose a deterministic customer-API failure mock; apply the Fast 3G CDP profile only to the Chromium project in `fixtures/index.ts`.

**Checkpoint**: All user stories can use shared authenticated pages, guarded GraphQL setup/verification/cleanup, page objects, independent data, and the configured browser/reporting matrix.

---

## Phase 3: User Story 1 - Certify Customer User Identity (Priority: P1) 🎯 MVP

**Goal**: Certify that a customer created in the Dashboard is a non-staff Saleor User and report the User suite independently.

**Independent Test**: Run the User component spec alone on any configured browser; it creates its own customer through the Dashboard, checks its persisted customer identity, and cleans it up.

### Tests and Implementation

- [X] T012 [P] [US1] Use the Playwright MCP planner/generator workflow to design and add a `test.describe('User')` suite in `tests/user/user-component.spec.ts`; tag every test `@acceptance` or `@regression`, create a customer through the Dashboard, verify its non-staff identity through the permitted persistence check, and clean it up; use `Certification Result.suite`, `Certification Result.tag`, and `Certification Result.testId` from `specs/001-saleor-customer-crud/data-model.md`, page-object methods only, the healer for diagnosed test-design failures, and the Playwright CLI for durable execution.

**Checkpoint**: The User component suite runs independently and distinguishes customer accounts from staff accounts.

---

## Phase 4: User Story 2 - Create and Read Customers (Priority: P1)

**Goal**: Certify Dashboard customer creation, list/search/detail reading, no-match behavior, and a controlled customer-service failure.

**Independent Test**: Run the Customer Management create/read spec alone; it uses only its own UI-created or fixture-seeded customer, verifies persisted state where applicable, and removes all test-owned data.

### Tests and Implementation

- [X] T013 [P] [US2] Use the Playwright MCP planner/generator workflow to design and add a `test.describe('Customer Management')` suite in `tests/customer-management/customer-crud.spec.ts`; tag every test `@acceptance` or `@regression` and cover live Dashboard create, list/search/detail reads, unmatched search, and a deterministic mocked-API failure that does not replace live CRUD certification; use `Certification Result.suite`, `Certification Result.tag`, and `Certification Result.testId` from `specs/001-saleor-customer-crud/data-model.md`, page-object methods only, the healer for diagnosed test-design failures, and the Playwright CLI for durable execution.

**Checkpoint**: Create/read coverage is independently runnable and distinguishes an empty result from a controlled service failure.

---

## Phase 5: User Story 3 - Update and Delete Customers (Priority: P1)

**Goal**: Certify Dashboard customer updates, deletion cancellation, and confirmed deletion without affecting records outside the test.

**Independent Test**: Run the update/delete spec alone; every case starts with its own fixture-seeded customer, checks the Dashboard result and persisted state, and performs or verifies cleanup.

### Tests and Implementation

- [X] T014 [P] [US3] Use the Playwright MCP planner/generator workflow to design and add a `test.describe('Customer Management')` suite in `tests/customer-management/customer-update-delete.spec.ts`; tag every test `@acceptance` or `@regression` and cover updating a seeded customer, cancelling deletion without change, and confirming deletion with an absence check; use `Certification Result.suite`, `Certification Result.tag`, and `Certification Result.testId` from `specs/001-saleor-customer-crud/data-model.md`, page-object methods only, the healer for diagnosed test-design failures, and the Playwright CLI for durable execution.

**Checkpoint**: Update and delete scenarios run independently with test-owned customer data and explicit cleanup outcomes.

---

## Phase 6: User Story 4 - Run and Investigate Certification (Priority: P1)

**Goal**: Give operators repeatable tag/browser selection, a hard default worker limit, browser-identifiable reports, and actionable failure evidence.

**Independent Test**: Use the documented Playwright CLI commands to list/select tagged tests, run selected browser projects in one process with no more than two workers, and inspect the HTML report and failure artifacts.

### Tests and Implementation

- [X] T015 [P] [US4] Document prerequisites, environment-variable names, permission preflight, MCP planner/generator/healer workflow, tag and browser CLI selection, two-worker limit, reports, and failure evidence in `docs/test-framework.md`; keep credentials and token values out of the documentation.

**Checkpoint**: Operators can select suites by tag and browser and can locate the report and failure evidence without launching concurrent browser commands.

---

## Phase 7: Polish & Cross-Cutting Validation

**Purpose**: Verify the shared framework and story increments against the quickstart and constitutional constraints.

- [ ] T016 Run the non-mutating list and strict type-check commands, then validate tagged browser runs and report artifacts using the steps in `specs/001-saleor-customer-crud/quickstart.md`; run Saleor-mutating scenarios only after Node 26 LTS and Dashboard staff credentials with `MANAGE_USERS` are available, and confirm the worker ceiling, per-test isolation, page-object boundary, and GraphQL contract.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; T001-T003 can start immediately and in parallel.
- **Foundational (Phase 2)**: Starts after Setup. T004-T006, T008, and T009 can be developed in parallel. T007 depends on T006; T010 depends on T005; T011 depends on the shared runner, authentication, page objects, GraphQL, and data fixtures.
- **User Stories (Phases 3-6)**: All depend on Phase 2. US1, US2, US3, and US4 modify distinct test/documentation files and can be implemented in parallel. A story's tests never depend on another story's Saleor data.
- **Polish (Phase 7)**: Depends on the desired user stories and shared framework being complete.

### User Story Dependencies

- **US1 (P1)**: Depends on Phase 2 only; no dependency on another story.
- **US2 (P1)**: Depends on Phase 2 only; no dependency on another story.
- **US3 (P1)**: Depends on Phase 2 only; no dependency on another story.
- **US4 (P1)**: Depends on Phase 2 for runner/report behavior; documentation can proceed in parallel with US1-US3.

### Parallel Opportunities

- Run T001, T002, and T003 concurrently; they affect separate files.
- After Setup, develop T004, T005, T006, T008, and T009 concurrently; each owns a different file.
- After Phase 2, develop T012, T013, T014, and T015 concurrently; each story task owns a distinct test or documentation file.
- Execute multiple selected browser projects in one Playwright CLI invocation with `--workers=2`. Do not launch separate browser commands concurrently against Saleor.

### Parallel Examples by User Story

- **US1**: Develop T012 in parallel with T013, T014, and T015 after Phase 2; validate independently with `npx playwright test tests/user/user-component.spec.ts --project=chromium --project=edge --project=firefox --workers=2`.
- **US2**: Develop T013 in parallel with T012, T014, and T015 after Phase 2; validate independently with `npx playwright test tests/customer-management/customer-crud.spec.ts --project=chromium --project=edge --project=firefox --workers=2`.
- **US3**: Develop T014 in parallel with T012, T013, and T015 after Phase 2; validate independently with `npx playwright test tests/customer-management/customer-update-delete.spec.ts --project=chromium --project=edge --project=firefox --workers=2`.
- **US4**: Develop T015 in parallel with T012-T014 after Phase 2; validate acceptance or regression selections separately with one CLI process at a time and `--workers=2`.

## Implementation Strategy

### MVP First (User Story 1)

1. Complete Setup and the shared Foundational phase.
2. Complete T012 and run the User component suite independently on the supported browser projects.
3. Confirm UI-driven creation, non-staff persistence state, isolated cleanup, and a distinct User-suite report before proceeding.

### Incremental Delivery

1. Complete Setup and Foundational tasks.
2. Deliver US1 as the MVP.
3. Add US2 create/read coverage, then US3 update/delete coverage; each story remains independently runnable.
4. Complete US4 operator documentation and validate tags, browser selection, concurrency, reports, and failure evidence.

## Format Validation

- Every implementation task uses the `- [ ] T###` checklist form.
- `[P]` appears only on tasks with distinct files and no incomplete task dependency.
- `[US1]` through `[US4]` labels appear only in their corresponding user-story phases.
- Each task names its target file or files.
