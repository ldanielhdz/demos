# Feature Specification: Validate Saleor Customer Management

**Feature Branch**: `main` (existing branch, feature 001)

**Created**: 2026-12-20

**Status**: Draft

**Input**: Certify staff customer management in an external Saleor environment, with
selectable browser coverage, a two-test limit and evidence for investigating failures.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reach and find customers (Priority: P1)

As a release tester, I need to distinguish account access problems from a broken
customer lookup so that I can direct failures to the right team.

**Why this priority** — Every customer workflow depends on authorized access.

**Independent Test** — Run the User access check with a fresh session. Run lookup
separately with a uniquely identified synthetic customer prepared for that case.

**Acceptance Scenarios**

1. **Given** authorized staff, **When** they sign in and open Customers, **Then** the
   list, search and creation action are available even if the list has no entries.
2. **Given** an independently prepared customer, **When** staff search by exact email
   and open the matching record, **Then** the displayed name and email match that record.
3. **Given** an unused email, **When** staff search for it, **Then** there is no matching
   customer and the result is distinguishable from a failed request.
4. **Given** invalid credentials or insufficient access, **When** a live check starts,
   **Then** dependent operations are blocked before changes and the report identifies
   the access problem without disclosing credentials.

---

### User Story 2 - Certify customer changes independently (Priority: P1)

As a release tester, I need separate proof that staff can create, correct and remove a
customer and that each saved change persists after leaving the page.

**Why this priority** — A success message alone cannot establish that the change persisted.

**Independent Test** — Run each case alone. Creation starts with an unused email.
Every other case arranges its own disposable non-staff customer.

**Acceptance Scenarios**

1. **Given** a unique test email and name, **When** staff save a new customer, **Then**
   exactly one matching customer can be reopened and its stored identity and values agree.
2. **Given** an existing test customer, **When** staff change the surname and save,
   **Then** reopening shows the new surname on the same customer, the email is unchanged
   and the stored record agrees.
3. **Given** a disposable customer, **When** staff confirm deletion, **Then** the list
   no longer returns that customer and a successful independent lookup confirms absence.
4. **Given** an email already assigned to a test customer, **When** staff attempt a
   duplicate creation, **Then** the rejection is visible and the original remains unique
   and unchanged.
5. **Given** a prepared customer, **When** staff cancel deletion, **Then** the same
   customer remains accessible with all original values.
6. **Given** a simulated save rejection, **When** staff attempt an update, **Then** the
   screen communicates failure without claiming success. The report labels this as
   simulated evidence and excludes it from live persistence claims.

---

### User Story 3 - Control certification runs (Priority: P1)

As a test operator, I want to choose a suite, coverage tag and browser without exceeding
the shared Saleor account limit.

**Why this priority** — Parallel browser runs can otherwise exhaust the account allowance.

**Independent Test** — Select one browser and tag, then request all browsers with more
than two eligible cases and inspect the execution times.

**Acceptance Scenarios**

1. **Given** the User suite, **When** selected, **Then** its general access check and
   Customer Management cases run once each. Selecting Customer Management alone excludes
   the general check while retaining its own access setup.
2. **Given** either coverage tag and one browser, **When** selected together, **Then**
   only matching cases run on that browser. A selection with no cases reports no coverage.
3. **Given** overlapping runs and retries using the same account, **When** two tests are
   active, **Then** a third waits until a slot is free, including during cleanup.
4. **Given** a requested Chromium 3G run, **When** results are reviewed, **Then** the
   network profile is identifiable and other browsers retain their normal profile.

---

### User Story 4 - Investigate a failed certification (Priority: P2)

As a release reviewer, I want to identify the failing step and see what happened without
having to reproduce the problem first.

**Why this priority** — A browser-specific failure must remain diagnosable after a retry.

**Independent Test** — Review a controlled failure followed by a passing retry and a
separately blocked case.

**Acceptance Scenarios**

1. **Given** a failed check, **When** the reviewer opens its result, **Then** the
   expected and actual outcomes, failed step and safe recording are available together.
2. **Given** a successful retry, **When** results are summarized, **Then** both attempts
   and the original evidence remain visible and the case is flagged as intermittent.
3. **Given** a missing browser result or blocked case, **When** certification is reviewed,
   **Then** the report identifies incomplete coverage and cannot claim a clean pass.

### Edge Cases

- A timeout after saving leaves the outcome uncertain. Reconcile by unique test identity
  before retrying. Never delete an unverified match or blindly repeat the save.
- A failed lookup or expired session cannot prove deletion. Record the verification gap.
- When cleanup fails, retain the original outcome and report the outstanding synthetic
  record separately for recovery. An already confirmed deletion needs no second removal.
- When a recording would expose secrets or unrelated customers, withhold unsafe material
  and provide a sanitized sequence of actions and the reason for withholding it.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** — The framework MUST group checks by Saleor Core component and separately
  selectable feature. Initially only **User** (general access) and its **Customer
  Management** suite (customer operations) are active. Future components MUST follow
  the same pattern. Unimplemented components MUST NOT count as covered.
- **FR-002** — The framework MUST validate staff access and identify missing settings,
  failed sign-in and insufficient permissions before attempting affected changes.
- **FR-003** — Each of create, read, update and delete MUST have an independent Dashboard
  case with the outcomes in stories 1 and 2. Compare saved changes with stored state.
  Direct service access is limited to preparation, persistence checks and cleanup.
  A second service-only customer lifecycle suite is excluded.
- **FR-004** — Each case MUST isolate its session and data, track ownership, and clean up
  after success or failure. Never modify staff, unrelated customers or existing orders.
- **FR-005** — The framework MUST cover no match, duplicate email, cancelled deletion
  and simulated save failure. Simulated responses MUST be confined to their case.
- **FR-006** — Every case MUST carry at least one of `@acceptance` or `@regression`.
  Acceptance includes general access and all four positive operations. Regression includes
  those cases plus the negative, cancellation and simulated cases. Selecting both tags
  MUST run each matching case once per browser before retries.
- **FR-007** — Operators MUST be able to combine suite, tag and browser filters and run
  Chromium, Microsoft Edge and Firefox individually or together. Chromium MUST offer
  optional 3G conditions. Full certification requires all three browsers.
- **FR-008** — At most two tests MAY be active across framework runs sharing the Saleor
  account, including setup, retries and cleanup. Additional cases MUST wait.
- **FR-009** — Reports MUST identify suite, scenario, tags, browser, network profile,
  live or simulated evidence, attempt, start and finish times, outcome and totals.
  Distinguish passes, failures, blocked and skipped cases, and separate environment,
  product and test-design problems when known. Unknown causes MUST remain unclassified.
- **FR-010** — Every failed attempt MUST retain a reviewable recording of the steps
  leading to failure, expected and observed results, and any cleanup issue. Credentials,
  session secrets and unrelated personal information MUST be excluded from shared evidence.
- **FR-011** — Operators MUST have instructions for selecting runs, interpreting results,
  locating evidence and recovering owned test records after interrupted cleanup.

### Key Entities

- **Customer** — A non-staff account identified by a stable identity, email and name.
  Test ownership determines which records may be changed or removed.
- **Suite and scenario** — A component or feature grouping and an independently selectable
  check with expected outcomes and coverage tags.
- **Certification run** — The selected coverage, shared account, browsers and network conditions.
- **Attempt** — One execution of a scenario on one browser, linked to timing, outcome,
  recording, cleanup status and any retry.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** — All 12 combinations of four customer operations and three browsers yield
  separate verdicts. Every operation can be run alone with the same expected outcome.
- **SC-002** — Across all six browser and tag combinations, 100% of matching cases and
  zero unselected cases run. Combined selections produce zero duplicate initial attempts.
- **SC-003** — With at least three cases competing across overlapping runs, at most two
  execution intervals overlap at any instant, including retries and cleanup.
- **SC-004** — For every failed attempt in a sample run, a reviewer can identify the
  scenario, browser, failed step and discrepancy from the report without rerunning it.
  No missing browser or empty selection is presented as a complete pass.
- **SC-005** — After a passing run and an induced failure with cleanup access available,
  zero owned customers remain and zero unrelated records have changed. Every deliberately
  blocked cleanup produces a recovery entry.
- **SC-006** — A reviewer can distinguish all simulated outcomes from live results and
  find the original failure for every retried case. Shared evidence exposes zero secrets.

## Assumptions

- [Saleor Core Concepts](https://docs.saleor.io/developer) defines the component catalog.
  The project calls the documented Users component **User**. Staff management, customer
  self-service, migration, exports, order validation and email delivery are out of scope.
- [Customer Management](https://docs.saleor.io/developer/users/customer-management)
  establishes the non-staff customer boundary and the `MANAGE_USERS` permission. The
  operator supplies authorized staff access and service credentials for the same environment.
  Synthetic addresses must be safe for any configured notifications.
- **Observed during read-only exploration** — Staff sign-in reached Customers. The list
  exposed Search customers, Filters and Create customer. The creation form included
  customer names, email, address, note and Save. A separate authorized customer query
  succeeded against Saleor 3.23.49. No customer changes were submitted. Write permissions,
  validation messages and saved outcomes remain to be exercised during certification.
- The [project constitution](../../.specify/memory/constitution.md) governs exploration,
  generation, execution and repair. A discovery session does not count as a certification run.
