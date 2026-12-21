---
description: "Implementation tasks for Saleor Customer Management certification"
---

# Tasks: Validate Saleor Customer Management

Follow the [plan](plan.md), [specification](spec.md), [research](research.md) and
[constitution](../../.specify/memory/constitution.md). Use the [scenario catalog](contracts/scenarios.md),
[runner contract](contracts/runner.md), [Saleor contract](contracts/saleor.md) and
[quickstart](quickstart.md) as acceptance references.

## Format: `[ID] [P?] [Story] Description`

IDs are sequential. [P] denotes a file-independent task eligible for the parallel
batch listed below once its prerequisites pass. US1–US4 identify specification stories,
while US-01 and CM-01 through CM-08 identify browser cases.

## Path Conventions

Implementation paths start at the project root. Design references resolve alongside
this file. Field citations use the literal row and field names in [data-model.md](data-model.md).
Keep diagnostics under `framework-checks/` outside the live browser counts.

## Phase 1: Setup (Shared Infrastructure)

**Goal** — Prepare the existing project for reproducible TypeScript development.

- [X] T001 Verify the latest Node.js LTS and stable Playwright, align Node types, TypeScript and dotenv in `package.json`, refresh `package-lock.json` and verify a clean install, matching Chromium and Firefox binaries and installed Microsoft Edge.
- [X] T002 [P] Extend strict no-emit checking in `ts.config.json` to pages, fixtures, support, reporters, framework checks, tests and both Playwright configurations.
- [X] T003 [P] Protect local environment files, auth state, private recordings, reports and per-run output in `.gitignore` and verify exclusions without printing credentials.
- [X] T004 [P] Document empty placeholders for the five Saleor connection settings, coordination directory and optional network profile in `.env.example`, preserving the local `.env`.
- [X] T005 Define type checking and `npm run test:framework` in `package.json` with a separate offline `framework-checks/playwright.config.ts` that cannot discover live tests.

**Checkpoint** — Install and type checking succeed. Offline diagnostics do not require Saleor access.

## Phase 2: Foundational (Blocking Prerequisites)

**Goal** — Protect the shared account and make every attempt traceable before live work.

- [X] T006 [P] Exercise competing processes, queue timeouts, non-owner release, unavailable storage and interrupted claims with temporary directories in `framework-checks/admission.spec.ts`.
- [X] T007 [P] Exercise seed, authorized lookup, malformed responses, permission denial, mutation errors, ambiguous writes and cleanup with service doubles in `framework-checks/saleor-contract.spec.ts`.
- [X] T008 [P] Check valid tags, unique case ownership, expected project pairs, empty selection and side-effect-free discovery against the catalog in `framework-checks/catalog.spec.ts`.
- [X] T009 Implement environment validation and safe defaults in `support/settings.ts`. Separate discovery from execution, validate intended endpoints and require private coordination storage before Saleor work.
- [X] T010 [P] Build the independent nine-case inventory and suite-to-path mapping in `support/catalog.ts` from the scenario contract. [data-model.md](data-model.md) — `Suite.component`, `Suite.optional feature`, `Suite.display path`. [data-model.md](data-model.md) — `Scenario.stable ID`, `Scenario.story`, `Scenario.suite`, `Scenario.tags`, `Scenario.evidence mode`, `Scenario.expected steps`.
- [X] T011 [P] Implement account-wide atomic directory claims, bounded backoff, ownership checks, durable history and fail-closed recovery in `fixtures/admission.ts`. [data-model.md](data-model.md) — `Slot.account namespace`, `Slot.ordinal 1 or 2`, `Slot.owner nonce`, `Slot.host`, `Slot.process`, `Slot.attempt key`, `Slot.timestamps`.
- [X] T012 [P] Implement a separate authorized request context and typed setup, persistence and cleanup operations in `fixtures/graphql.ts`. Validate the deployed schema, scope credentials to the endpoint and distinguish access failures from verified absence.
- [X] T013 Create the immutable selection manifest, inherited run identifier and isolated output paths in `support/run.ts`. Keep final timing in an associated completion record. [data-model.md](data-model.md) — `Run.run ID`, `Run.account alias`, `Run.requested filters`, `Run.expected case/browser pairs`, `Run.versions`, `Run.command`, `Run.start/end UTC`.
- [X] T014 Implement the attempt lifecycle and safe incremental step journal including pre-admission failures in `fixtures/evidence.ts`. Keep queue time separate from occupancy. [data-model.md](data-model.md) — `Attempt.run ID`, `Attempt.scenario ID`, `Attempt.project`, `Attempt.retry index`, `Attempt.network`, `Attempt.request/admission/end times`, `Attempt.slot`, `Attempt.step log`, `Attempt.verdict`, `Attempt.cause`, `Attempt.cleanup`. [data-model.md](data-model.md) — `Evidence.attempt key`, `Evidence.ordered timestamped steps`, `Evidence.expected and actual outcomes`, `Evidence.safe artifact references`, `Evidence.withholding reason`.
- [X] T015 Implement pre-write journaling, unique synthetic identities, verified ownership, bounded reconciliation and teardown after failure in `fixtures/customers.ts`. Preserve prior outcomes and never replay uncertain mutations. [data-model.md](data-model.md) — `Customer intent.attempt key`, `Customer intent.unique synthetic email`, `Customer intent.ownership marker`, `Customer intent.expected names`, `Customer intent.optional Saleor ID`, `Customer intent.state`.
- [X] T016 Implement private unresolved-work handoff and owner-verified reconciliation in `support/recovery.ts`. Require reserved capacity, confirm termination before takeover and quarantine ambiguous records. [data-model.md](data-model.md) — `Recovery entry.intent key`, `Recovery entry.last verified identity`, `Recovery entry.operation`, `Recovery entry.failure class`, `Recovery entry.resolution`.
- [X] T017 Compose the shared test export in `fixtures/test.ts`. Make admission automatic before all Saleor setup, retain it through context disposal and cleanup, and require each retry to reacquire after reconciliation.
- [X] T018 Wire `playwright.config.ts` to discover only `tests/user/`, set two workers globally, use Chromium, Edge via msedge and Firefox, isolate run output and disable automatic publication of sensitive traces or screenshots.
- [X] T019 Run `npm run test:framework` against `framework-checks/playwright.config.ts`, verify exclusive claims and atomic archive on the target coordination storage and resolve any failed foundation checks before live work.

**Checkpoint** — No live request bypasses admission. A failed write cannot cause blind deletion.
The independent inventory can describe future cases without counting them as executed.

## Phase 3: User Story 1 - Reach and find customers (P1, MVP)

**Goal** — Distinguish staff access, exact lookup and successful empty searches from failures.

**Independent test** — Run US-01, CM-02 and CM-05 individually on Chromium. Verify
fresh sign-in, the prepared identity and an unused email. A denied account or failed
search must never be reported as a successful lookup.

### Tests for User Story 1

- [X] T020 [P] [US1] Cover missing settings, denied staff or service access, stale state renewal, isolated contexts and zero changes on blocked setup in `framework-checks/access.spec.ts`.
- [X] T021 [P] [US1] Use the Playwright MCP planner to confirm sign-in, Customers access, exact matches, empty results and request failure distinctions. Record preconditions and observed outcomes without personal data in `specs/001-validate-saleor-customers/contracts/scenarios.md`.

### Implementation for User Story 1

- [X] T022 [P] [US1] Implement staff login, denial detection and protected-view status in `pages/sign-in.page.ts` using verified accessible controls.
- [X] T023 [P] [US1] Implement Customers navigation, successful search completion, exact matching, no match and opening a record in `pages/customer-list.page.ts`.
- [X] T024 [P] [US1] Expose visible customer identity and names through retryable assertions in `pages/customer-editor.page.ts`.
- [X] T025 [US1] Implement fresh login and protected state reuse in `fixtures/auth.ts` under `playwright/.auth/<run>/<project>/<worker>.json`. Validate restoration per context, renew once before changes, check effective permissions and dispose of expired state.
- [X] T026 [US1] Connect authenticated pages, fresh access mode, prepared customers and unused identities to `fixtures/test.ts`. Classify denied prerequisites as blocked before writes and confirm T020 passes.
- [X] T027 [P] [US1] Use the MCP generator for US-01 in `tests/user/access.spec.ts` with the User describe group, fresh sign-in, list readiness, search, creation availability and both tags.
- [X] T028 [P] [US1] Use the MCP generator for CM-02 and CM-05 in `tests/user/customer-management/customer-crud.spec.ts` under nested User and Customer Management describe groups. Apply catalog tags and use only page object interfaces.
- [X] T029 [US1] Review both generated files for isolation and selector ownership, then run each ID separately with `npx playwright test tests/user --project=chromium --grep <ID>` and verify teardown against `framework-checks/access.spec.ts`.

**Checkpoint** — The access and lookup increment works independently. This is partial coverage.

## Phase 4: User Story 2 - Certify customer changes independently (P1)

**Goal** — Prove durable Dashboard writes and distinguish simulated rejection from persistence.

**Independent test** — Execute each change case by ID against its own disposable identity.
Verify the stored result, no unrelated changes and zero residual owned records after cleanup.

### Tests for User Story 2

- [X] T030 [P] [US2] Cover timeouts after saves, identity mismatch, failed absence checks, double deletion, interrupted cleanup and recovery in `framework-checks/customer-lifecycle.spec.ts` using controlled doubles.
- [X] T031 [P] [US2] Use the MCP planner with admitted, owned test records to verify edit, duplicate rejection, cancellation and confirmation controls plus the update operation shape. Save sanitized observations in `specs/001-validate-saleor-customers/contracts/scenarios.md`.

### Implementation for User Story 2

- [X] T032 [P] [US2] Add creation entry and post-deletion lookup to `pages/customer-list.page.ts` and create, edit, reopen, error, confirmation and cancellation actions to `pages/customer-editor.page.ts`.
- [X] T033 [P] [US2] Add a context-local CM-08 rejection in `fixtures/network.ts` matching the intended operation and owned ID. Reject ambiguous batches, pass unrelated requests through, count interceptions and remove the route on teardown.
- [X] T034 [P] [US2] Complete UI-created ID reconciliation, original-value checks and verified deletion handling in `fixtures/customers.ts`. Confirm the customer lifecycle diagnostics pass.
- [X] T035 [US2] Wire mutation ownership and mock teardown into `fixtures/test.ts` so persistent verification and cleanup always use the separate live service context.
- [X] T036 [US2] Use the MCP generator to add dual-tagged CM-01, CM-03 and CM-04 to `tests/user/customer-management/customer-crud.spec.ts`. Assert UI results and independent persistence for creation, surname change and deletion.
- [X] T037 [US2] Generate regression-only CM-06, CM-07 and CM-08 via MCP in `tests/user/customer-management/customer-crud.spec.ts`. Assert uniqueness, unchanged cancelled records and one visibly rejected simulated save.
- [X] T038 [US2] Run CM-01 through CM-08 separately via the CLI against `tests/user/customer-management/customer-crud.spec.ts`. Check a controlled assertion failure on owned data, unchanged control data and an explicit recovery entry for simulated blocked cleanup.

**Checkpoint** — All four operations run independently. Mocked evidence is identifiable.

## Phase 5: User Story 3 - Control certification runs (P1)

**Goal** — Select suites, tags, real browsers and network conditions under one account limit.

**Independent test** — Use catalog doubles to exercise filters and three competing
attempts. On the live suite, verify counts for each browser and inspect overlapping
run histories. A missing browser or empty selection cannot pass as full coverage.

### Tests for User Story 3

- [X] T039 [P] [US3] Add CLI selection contract checks for both suite paths, individual and combined tags, repeated projects, missing cases and empty selections in `framework-checks/selection.spec.ts`.
- [X] T040 [P] [US3] Exercise two concurrent invocations, delayed cleanup, failed workers, retries, worker overrides and a waiting third attempt in `framework-checks/overlap.spec.ts`. Calculate peak occupancy from archived intervals.
- [X] T041 [P] [US3] Validate Chromium-only throttling on an uncached controlled resource, unchanged Edge and Firefox settings and rejection of unsupported requests in `framework-checks/network.spec.ts`.

### Implementation for User Story 3

- [X] T042 [P] [US3] Resolve the intersection of path, project and grep filters in `support/catalog.ts`. Compare expected pairs with discovery, deduplicate unions and flag empty or missing coverage.
- [X] T043 [P] [US3] Implement pre-navigation Chromium CDP throttling in `fixtures/network.ts` using the profile in `research.md`, record effective settings and dispose sessions on teardown.
- [X] T044 [US3] Integrate validated selection and network settings in `playwright.config.ts` and `fixtures/test.ts`. Apply the profile before Dashboard navigation while keeping service traffic independent and rejecting invalid 3G selections.
- [X] T045 [US3] Run the selection and overlap sections of `specs/001-validate-saleor-customers/quickstart.md` after offline diagnostics. Confirm 5 acceptance and 9 regression cases per browser, 8 feature-only regression cases, 9 combined cases per browser and peak occupancy at most two.

**Checkpoint** — Six browser/tag combinations match the catalog. Concurrent runs share capacity.

## Phase 6: User Story 4 - Investigate a failed certification (P2)

**Goal** — Retain evidence for every attempt and distinguish incomplete, failed and intermittent runs.

**Independent test** — Feed a controlled first failure followed by a pass, denied setup,
an absent browser and an interrupted cleanup into reporting. Inspect the first recording
and verify totals, nonzero exits and redaction without rerunning customer actions.

### Tests for User Story 4

- [X] T046 [P] [US4] Add report contract checks for retries, blocked and skipped cases, missing attempts, complete subsets, cleanup problems and exit status in `framework-checks/report.spec.ts`.
- [X] T047 [P] [US4] Inject synthetic secret and personal-data markers into errors, steps and captures in `framework-checks/privacy.spec.ts`. Require safe fallback evidence even after a worker crash.

### Implementation for User Story 4

- [X] T048 [US4] Complete the allowlisted timeline in `fixtures/evidence.ts` with expected and observed step outcomes, private capture handling, safe withholding reasons and recoverable partial recordings.
- [X] T049 [US4] Join the planned inventory to individual attempts in `reporters/certification.ts`. Preserve retry history, original verdicts, cause, timing, effective network, live or simulated mode, versions, safe command, cleanup and separate coverage totals.
- [X] T050 [US4] Render sanitized JSON and HTML with navigable failed steps in `reporters/certification.ts` under `playwright-report/<run>/`. Enforce the runner contract exit rules including partial selections, missing evidence and intermittent cases.
- [X] T051 [US4] Register the reporter in `playwright.config.ts`, verify run output isolation and validate both artifacts with `framework-checks/report.spec.ts` and `framework-checks/privacy.spec.ts`. Confirm a reviewer can diagnose the initial discrepancy from the report alone.

**Checkpoint** — Missing coverage cannot look complete. Every failure has safe reviewable evidence.

## Phase 7: Polish & Cross-Cutting Concerns

**Goal** — Validate the integrated framework and document repeatable operation.

- [X] T052 [P] Document setup, version checks, slot provisioning, filters, CLI examples, 3G parameters, report interpretation and private evidence handling in `docs/running-tests.md`.
- [X] T053 [P] Document verified takeover, interrupted write reconciliation, recovery entry resolution, escalation of uncertain ownership and safe release in `docs/recovery.md` using `support/recovery.ts`.
- [X] T054 Review `tests/user/access.spec.ts` and `tests/user/customer-management/customer-crud.spec.ts` against the constitution. Verify named suites, stable IDs, tags, public page interfaces, isolated fixtures and suite hooks only where repeated arrangements justify them.
- [X] T055 Execute clean installation, strict compilation, offline diagnostics, independent runs, overlap checks and supplemental 3G validation from `specs/001-validate-saleor-customers/quickstart.md`. Record version and profile evidence in the run reports.
- [X] T056 Run the normal `npx playwright test` matrix from `playwright.config.ts`. Verify 27 unique initial pairs, 12 live CRUD verdicts, three simulated rejections and no unresolved owned records. Classify failures, use the Playwright healer only for test design defects and rerun affected cases and the matrix after fixes.
- [X] T057 Reconcile sanitized results against FR-001–FR-011 and SC-001–SC-006 in `specs/001-validate-saleor-customers/spec.md`. Record command, versions, report references, gaps and actual certification status in `docs/certification.md` without exposing private data.

**Checkpoint** — Report the observed result. Leave failed gates open until resolved.

## Dependencies & Execution Order

### Phase Dependencies

```text
Setup T001–T005 → Foundation T006–T019 → US1 T020–T029 → US2 T030–T038
                                         US2 complete → US3 T039–T045
                                         US3 complete → US4 T046–T051
                                         All stories  → Polish T052–T057
```

### User Story Dependencies

- US1 delivers access and lookup on the foundation. Completion does not require other stories.
- US2 reuses US1 page objects and writes to the same customer test file. Complete US1 first.
- US3 can start its offline diagnostics after the foundation. Integrate after US2 releases
  the network fixture and the full inventory exists. T045 uses discovery and slot history.
- US4 can start offline after T014 and T019. Finish reporter integration after US3
  stabilizes selection. Rerun selection checks with the final reporter in T055.
- These are implementation dependencies. No browser case requires a previous case to run.

### Within Each User Story

Write diagnostics against the contract before the implementation they exercise. Use
controlled doubles for destructive fault injection. Follow MCP planning with generation,
review and CLI execution for saved cases. Keep exploratory sessions within the same
account allowance. Never relax an assertion to make a failure disappear.

### Parallel Opportunities

After T001, run T002–T004 together. In the foundation, group T006–T008, then
T010–T012 after T009. T052 and T053 can proceed together once US4 is complete.
Serialize edits to shared files. Parallel development never increases live capacity.

## Parallel Example: User Story 1

After T019, pair T020 with T021. After discovery, split T022–T024 by page.
After T026, T027 and T028 target separate files. Serialize any shared MCP browser session.

## Parallel Example: User Story 2

After US1, pair T030 with T031. Once the deployed controls are known, T032, T033
and T034 can proceed independently. T036 and T037 edit the same file in sequence.

## Parallel Example: User Story 3

Run T039–T041 together against doubles. Pair T042 with T043 before T044 integration.

## Parallel Example: User Story 4

Write T046 and T047 in separate files against the agreed report format. Complete
T048 before connecting the timeline to the reporter.

## Implementation Strategy

### MVP First (User Story 1 Only)

Complete T001–T029. Demonstrate fresh access, an exact customer read and a successful
empty search, then show that denied access blocks changes. Report partial coverage.

### Incremental Delivery

Add independent customer changes, then selection controls and failure investigation.
Validate each story at its checkpoint. Reserve full certification for the completed matrix.

### Parallel Team Strategy

Assign one owner per changed file within each parallel batch. Merge fixture and
configuration work before running live scenarios against the shared account.

## Notes

Use the [validation guide](quickstart.md) for the commands and the [report contract](contracts/runner.md)
for verdicts. Check a task only after its stated evidence is available.
