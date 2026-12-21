# Feature Specification: Saleor Customer Management Test Framework

**Feature Branch**: `main`

**Created**: 2026-12-20

**Status**: Draft

**Input**: Define a test automation framework for Saleor customer-management CRUD, browser-specific acceptance and regression runs, failure reporting, and a maximum of two concurrent tests. Organize current coverage as a User component suite and a separate Customer Management suite.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Certify Customer User Identity (Priority: P1)

As a framework maintainer, I want customer records covered within the Saleor User component so that customer accounts are distinguished from staff accounts.

**Why this priority**: Saleor represents customers and staff with the same User type. The test scope must verify that customer workflows do not accidentally treat a customer as staff.

**Independent Test**: Create a uniquely identified customer through the Dashboard and verify its customer/non-staff classification using an authorized persistence check.

**Acceptance Scenarios**:

1. **Given** a staff account authorized to manage users, **When** it creates a test-owned customer, **Then** the account is represented as a customer and not as a staff account.
2. **Given** the User component suite is selected, **When** it runs independently, **Then** its result is reported separately from the Customer Management suite.

---

### User Story 2 - Create and Read Customers (Priority: P1)

As an authorized Saleor staff user, I want to create and find customer accounts so that customer records can be maintained through the Dashboard.

**Why this priority**: Creating and locating a customer are the entry points for the in-scope customer lifecycle.

**Independent Test**: Create a test-owned customer through the Dashboard, then verify its presence and details in the customer list and detail view.

**Acceptance Scenarios**:

1. **Given** an authorized staff account and valid unique customer details, **When** it creates a customer in the Dashboard, **Then** the Dashboard confirms the result and the customer can be found in the list and detail view.
2. **Given** a test-owned customer exists, **When** staff search for that customer and open the result, **Then** the displayed customer details match the saved record.
3. **Given** no customer matches a search, **When** staff perform that search, **Then** the Dashboard shows an empty result and does not present an unrelated customer as a match.
4. **Given** the customer service returns a controlled failure, **When** staff open or search the customer list, **Then** the Dashboard presents a failure state rather than a misleading empty or successful result.

---

### User Story 3 - Update and Delete Customers (Priority: P1)

As an authorized Saleor staff user, I want to update or remove a customer account so that customer information can be kept accurate and obsolete accounts can be removed.

**Why this priority**: Update and delete complete the requested customer CRUD coverage and must be validated without altering customer records outside the test run.

**Independent Test**: Each scenario starts with its own test-owned customer and can run without any other test having run.

**Acceptance Scenarios**:

1. **Given** a test-owned customer, **When** staff change editable customer details and save, **Then** the updated details appear in the Dashboard and match the saved record.
2. **Given** a test-owned customer, **When** staff cancel a deletion, **Then** the customer remains available and unchanged.
3. **Given** a test-owned customer, **When** staff confirm its deletion, **Then** the customer account is no longer available in the customer list or persistence check.

---

### User Story 4 - Run and Investigate Certification (Priority: P1)

As a QA operator, I want to select acceptance or regression coverage by browser and receive actionable results so that I can certify customer-management behavior and investigate failures.

**Why this priority**: CRUD coverage is useful only when runs are repeatable, limited to the Saleor environment's capacity, and diagnosable.

**Independent Test**: Run either tag against one or more supported browsers and verify the run respects the concurrency limit and reports each test result by browser.

**Acceptance Scenarios**:

1. **Given** tests tagged `@acceptance` or `@regression`, **When** an operator selects a tag and browser, **Then** only matching tests run for that browser and each test receives an individual result.
2. **Given** tests are running across selected browsers, **When** the run is observed, **Then** no more than two tests execute concurrently.
3. **Given** a test fails, **When** the run report is reviewed, **Then** it identifies the failed test, browser, failure context, and evidence sufficient for investigation.
4. **Given** a test-design failure is found during initial exploration, **When** the test is revised, **Then** the planner/generator workflow is used and the healer is used for test-design failures; durable test runs are performed through the Playwright CLI.

## Edge Cases

- A canceled customer creation or deletion does not leave a partial or unintended change.
- A search with no matching customer returns a clear empty state and no unrelated result.
- A controlled customer API failure is reported as an error, not as a successful empty result.
- Saleor documents that deleting a customer with related orders retains order history; phase one does not automate this scenario because a safe, repeatable finalized-order cleanup mechanism is not defined.
- A test must not update or delete a customer that it did not create or explicitly prepare as test data.
- Runs must not start when the required staff permission or test-data cleanup capability is unavailable.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The framework MUST provide a general `User` component suite and a separate `Customer Management` suite. The initial scope MUST exclude other Saleor components; future component coverage MUST use the same component-suite and feature-suite separation.
- **FR-002**: The Customer Management suite MUST cover customer creation, list/search/detail reading, update, and deletion through the Saleor Dashboard.
- **FR-003**: Customer-management operations MUST run with a staff account authorized with Saleor's `MANAGE_USERS` permission.
- **FR-004**: Each test MUST establish its own prerequisites, use uniquely identifiable test-owned data, and clean up its own data. Tests MUST NOT depend on prior tests or alter unrelated customer records.
- **FR-005**: GraphQL access MUST be limited to test setup, persisted-state checks, and cleanup. The framework MUST NOT duplicate the customer CRUD suite through GraphQL.
- **FR-006**: The User component suite MUST verify that customer accounts are non-staff user accounts.
- **FR-007**: Each test MUST be tagged with at least one of `@acceptance` or `@regression`. Operators MUST be able to select tests by tag and run them independently for each supported browser: Chromium, Microsoft Edge, and Firefox.
- **FR-008**: A run MUST execute no more than two tests concurrently across the selected browsers.
- **FR-009**: Results MUST identify each test outcome by browser. Every failure MUST retain the test identity, browser, failure context, and enough evidence for investigation.
- **FR-010**: The framework MUST include a deterministic mocked-API failure scenario for customer-management behavior. Mocked responses MUST NOT replace live Dashboard CRUD certification.
- **FR-011**: Initial exploration and test planning/generation MUST use the Playwright MCP planner/generator workflow. The Playwright healer MUST be used to address test-design failures. Durable test execution MUST use the Playwright CLI.
- **FR-012**: Saleor remains an external system. Credentials and tokens MUST be read from local environment configuration and MUST NOT be included in specifications, test reports, or committed files.

### Key Entities

- **Saleor User**: A Saleor account that may represent staff or a customer. Customer records in this scope MUST be non-staff users.
- **Customer account**: A non-staff Saleor User with customer profile information that can be created, found, updated, or deleted by authorized staff.
- **Test-owned customer**: A uniquely identifiable customer created or prepared for one test run and eligible for that run's cleanup.
- **Certification result**: The outcome of one test for one browser, including failure context when applicable.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All four customer lifecycle operations—create, read, update, and delete—have at least one independently runnable scenario in each supported browser.
- **SC-002**: Every test is selectable by its acceptance or regression tag, and each selected test receives a result for each browser selected for the run.
- **SC-003**: No run exceeds two concurrently executing tests.
- **SC-004**: 100% of failed tests identify the browser, test, and failure context needed to distinguish the failing customer-management action.
- **SC-005**: Each test can run from a clean starting state without relying on data created by another test; no test changes customer records outside its own test data.
- **SC-006**: The User component suite and Customer Management suite can be run and reported separately.

## Assumptions

- Phase one covers the Saleor User component only as it relates to customer accounts, plus the separate Customer Management suite. Other areas listed in the [Saleor developer overview](https://docs.saleor.io/developer)—Channels, Products, Attributes, Checkout, Orders, Payments, Stock, Shipping, Discounts, Taxes, and Modeling—are future scope and MUST follow the same component/feature suite separation when added.
- The target Saleor environment is a non-production environment where tests may create and delete synthetic customer data. Tests do not use or delete pre-existing customer data.
- The Dashboard account and the GraphQL authorization derived from its authenticated session are expected to have the permissions required for customer management. Saleor's [customer management documentation](https://docs.saleor.io/developer/users/customer-management) requires `MANAGE_USERS`; a separate privileged API token is not required.
- Exploration confirmed that the configured Dashboard credentials sign in and can open the Customers page. The configured standalone GraphQL token is non-staff and lacks `MANAGE_USERS`, so the framework uses the Dashboard session to obtain GraphQL access rather than requiring privileges on `SALEOR_API_TOKEN`.
- Saleor documents that staff-created customers do not need an immediate password and that deleting a customer does not remove related orders. Order retention remains documented behavior, not an automated phase-one scenario, because the framework must clean up test-owned data.
- A controlled API failure is tested as an error-handling scenario only; core CRUD scenarios use the live Saleor Dashboard.
