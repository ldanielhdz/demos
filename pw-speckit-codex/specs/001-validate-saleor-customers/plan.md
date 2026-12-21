# Implementation Plan: Validate Saleor Customer Management

**Branch**: `main` | **Date**: 2026-12-20 | **Spec**: [spec.md](spec.md)

Spec Kit resolved feature `001-validate-saleor-customers`. The checkout remains on
`main`. This document covers design through Phase 1.

## Summary

Certify four independent Dashboard operations for non-staff Saleor customers in
Chromium, Microsoft Edge and Firefox. Place general access under User and eight
customer cases under Customer Management. Five cases per browser form acceptance.
All nine form regression. The complete matrix yields 27 distinct results, including
12 live CRUD results and three simulated update rejections.

Use Playwright Test with TypeScript page objects and shared fixtures. Reserve capacity
before any Saleor setup and keep it through cleanup across overlapping CLI runs.
Compare UI outcomes to stored data and preserve sanitized evidence for each failure.
No Saleor source, deployment or production data changes are part of this project.

## Technical Context

| Area | Decision |
| --- | --- |
| Language/version | Strict TypeScript, ES2022 target, NodeNext resolution, latest Node.js LTS. Validate actual versions at certification. |
| Primary dependencies | Latest stable @playwright/test, TypeScript, Node types and dotenv. Use Playwright request contexts for GraphQL and Node filesystem APIs for coordination. |
| Storage | External Saleor, private per-run auth files, shared slot history and ownership journal, sanitized reports. No new Saleor tables. |
| Testing | MCP discovery and generation, Playwright CLI for saved tests, separate runner diagnostics and static type checks. |
| Target platform | Windows development and compatible runners with Chromium, actual Edge via msedge and Firefox. Shared storage is required across hosts using one account. |
| Project type | External web test automation framework with CLI and HTML/JSON reports. |
| Performance goals | At most two admitted attempts across runs. Optional Chromium 3G profile of 400 ms and 50,000 bytes/s in each direction. |
| Constraints | Authorized disposable records only. No raw selectors in tests. No direct GraphQL CRUD suite. Every failed attempt must remain reviewable. |
| Scale/scope | One component, one feature, nine scenarios, six browser/tag selections. Reuse component and feature nesting for future work. |

The [research record](research.md) resolves tool versions, cross-run admission, state
reuse, synthetic data, mocking, throttling and reporting. Earlier read-only exploration
does not establish write permissions or certify any browser.

## Constitution Check

Gates evaluated against [constitution v1.0.0](../../.specify/memory/constitution.md)
before research and after design. Pass describes design compliance. The existing sample
configuration must still be replaced for certification.

| Gate | Before research | After Phase 1 |
| --- | --- | --- |
| I. External scope | Pass — customer behavior only | Pass — [scenario IDs](contracts/scenarios.md) map to the spec, operator docs go in docs/. |
| II. Evidence | Pass — UI, persistence and simulation required | Pass — [service boundary](contracts/saleor.md) restricts calls and isolates CM-08. |
| III. Page objects | Pass — centralize UI behavior | Pass — sign-in, list and editor own all interactions and locators, including generated ones. |
| IV. Shared fixtures | Pass — isolate sessions and data | Pass — [model](data-model.md) tracks ownership, private state and failure recovery. |
| V. Independent suites | Pass — no ordered dependencies | Pass — named describe groups, independent setup and complete tag mapping. |
| Toolchain and browsers | Pass — current LTS and stable Playwright required | Pass — [validation](quickstart.md) checks versions, actual Edge, all browsers and opt-in Chromium 3G. |
| Development and review | Pass — MCP and CLI roles defined | Pass — generation review, isolated execution, full matrix and controlled healing below. |

## Project Structure

### Documentation (this feature)

```text
specs/001-validate-saleor-customers/
├── spec.md
├── checklists/requirements.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   ├── scenarios.md
│   ├── saleor.md
│   └── runner.md
└── quickstart.md
```

### Source Code (repository root)

Proposed implementation layout. The existing Playwright sample and seed remain outside
certification discovery. Runtime artifacts are private and excluded from source control.

```text
playwright.config.ts
ts.config.json
package.json
package-lock.json
pages/
├── sign-in.page.ts
├── customer-list.page.ts
└── customer-editor.page.ts
fixtures/
├── test.ts
├── admission.ts
├── auth.ts
├── graphql.ts
├── customers.ts
├── network.ts
└── evidence.ts
support/
├── settings.ts
├── catalog.ts
└── recovery.ts
reporters/certification.ts
tests/user/
├── access.spec.ts
└── customer-management/customer-crud.spec.ts
framework-checks/
docs/
├── running-tests.md
└── recovery.md
playwright/.auth/
playwright-report/
test-results/
```

**Structure decision** — Extend the existing single Node project. Keep test files
focused on business steps and assertions. Compose fixtures through one exported test
interface. Keep diagnostic checks outside the live suite. Persist the ownership
journal under the coordination root so deleting local test output cannot erase it.

## Delivery sequence and acceptance gates

1. **Runner foundation.** Enable dotenv configuration, validate the five Saleor inputs,
   protect secrets and run-specific output paths, expand strict type checking and set
   the three projects. Replace the starter WebKit entry with real Edge. Implement the
   [runner contract](contracts/runner.md), catalog and report manifest before live
   writes. Prove two-process admission and crash handling with doubles.
2. **Access and read.** Use the Playwright MCP planner to confirm the deployed screens
   and record any refinements in the [catalog](contracts/scenarios.md). Implement
   admission-dependent fixtures, protected storage reuse, read-only preflight, customer
   intents and cleanup. Use the MCP generator for US-01, CM-02 and CM-05. Review every
   generated test for page object use, tags, isolation and safe evidence.
3. **Customer changes.** Verify deployed edit, confirmation and error controls with
   disposable customers. Use the MCP generator for CM-01, CM-03, CM-04 and CM-06 through
   CM-08. Require verified cleanup and safe failure handling before scaling
   to multiple browsers. Record the operation shape used for the scoped mock.
4. **Certification.** Execute each saved case alone through the CLI, then exercise the
   full matrix and optional throttling. Classify failures. Use the Playwright healer
   only for test design issues, review fixes and rerun through the CLI without weakening
   assertions. Document environment and suspected product defects separately. Publish
   operator and recovery instructions in `docs/` and run the [quickstart](quickstart.md).

| Specification coverage | Required proof |
| --- | --- |
| FR-001, FR-006, FR-007 · SC-001, SC-002 | Catalog reconciliation, individual CRUD runs, six selections, 3G check and complete three-browser matrix. |
| FR-002–FR-005 · SC-005 | Blocked access, independent UI and storage checks, negative and simulated cases, interrupted cleanup and unchanged unrelated control data. |
| FR-008 · SC-003 | Overlapping invocations with a waiting third case, delayed teardown, retries and crash recovery. |
| FR-009–FR-011 · SC-004, SC-006 | Review a first failure followed by a pass, partial coverage, safe recordings, recovery instructions and redaction checks. |

## Complexity Tracking

No constitutional exceptions. The shared admission fixture addresses the cross-run
limit in FR-008. The custom reporter preserves attempt history and safe evidence under
FR-009 and FR-010. Both decisions and alternatives are documented in [research](research.md).
