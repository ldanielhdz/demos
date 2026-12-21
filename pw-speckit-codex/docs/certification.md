# Saleor Customer Management certification

**Certified on 2026-12-21 UTC.** The normal matrix passed all 27 initial attempts
in 44.7 seconds, including 12 live CRUD verdicts and three explicitly mocked rejection
checks. No retries, missing cases, skipped checks or cleanup failures occurred in the
final run. The journal showed zero unresolved customers and zero occupied slots afterward.

| Browser | Version | Normal | Supplemental 3G acceptance |
| --- | --- | --- | --- |
| Chromium | 161.0.8219.4 | 9/9 | 5/5 |
| Microsoft Edge | 159.0.4402.55 | 9/9 | Outside profile |
| Firefox | 162.0.1 | 9/9 | Outside profile |

- Normal run `8b22d63a-1b04-4c05-a463-23c6f4ecb1f3` used `npx playwright test` from
  04:24:21 to 04:25:06 UTC. [Open the local report](../playwright-report/8b22d63a-1b04-4c05-a463-23c6f4ecb1f3/index.html).
- Throttled run `829cbd5e-d13d-4aa2-929a-b59e5589549a` used `SALEOR_NETWORK=3g`
  and `npx playwright test --project=chromium --grep '@acceptance'` from 04:14:55 to
  04:24:10 UTC. All five passed without retry at 400 ms latency and 50,000 bytes/s
  each way. [Open the local report](../playwright-report/829cbd5e-d13d-4aa2-929a-b59e5589549a/index.html).

## Coverage and evidence

All commands ran from the project root on Windows with Node 26.15.1 LTS, Playwright
1.66.1 and TypeScript 7.1.2. Saleor reported version 3.23.49 during discovery.
Run IDs below identify local files in `playwright-report/<run>/`. These files are
ignored by Git. Each run has a sanitized HTML report and a JSON record.

| Requirement | Check | Evidence |
| --- | --- | --- |
| FR-001, FR-006, SC-002 | Scope, browser and tag intersections | Each browser ran 5 acceptance and 9 regression cases. Both tags together ran 9 unique cases per browser. Feature-only regression ran 8 on Edge. |
| FR-002 | Access and missing configuration | US-01 used a fresh session. Offline diagnostics checked blocked setup, expired sessions and denied access. |
| FR-003, SC-001 | Independent Dashboard operations | CM-01 through CM-04 ran individually on Chromium and in the browser matrix. The GraphQL service supplied setup, stored-state checks and cleanup. |
| FR-004, SC-005 | Ownership and recovery | A controlled assertion failure removed the owned record and preserved a separate control. A blocked cleanup produced a recovery entry in offline testing. |
| FR-005, SC-006 | Negative and simulated checks | Empty lookup, duplicate rejection and cancelled deletion used real data. CM-08 simulated an update rejection once per browser. |
| FR-007 | Browser projects and throttling | The normal run used the installed Edge channel plus Chromium and Firefox. A separate Chromium run throttled all browser traffic before navigation. |
| FR-008, SC-003 | Shared capacity | Overlapping CLI invocations on this host reached a peak of two occupied slots. Offline tests covered retries, delayed teardown and worker loss. Cross-host storage was not exercised. |
| FR-009, FR-010, SC-004, SC-006 | Reports and failure investigation | A synthetic failure and passing retry preserved both attempts and failed the run. Empty selection exited 1. Reviewed the failure timeline at desktop and mobile widths. Scanned report files for configured credentials and synthetic email addresses. |
| FR-011 | Operating procedures | [Runner guide](running-tests.md) and [recovery guide](recovery.md). |

## Reproduction

Use the [validation guide](../specs/001-validate-saleor-customers/quickstart.md) for
environment prerequisites, selections, overlap checks and expected exit statuses.
`npm ci`, `npm run typecheck` and `npm run test:framework` succeeded. The latter passed
27 offline checks including an uncached local transfer under the 3G profile.

| Project | Acceptance run | Regression run | Combined tags run |
| --- | --- | --- | --- |
| Chromium | `6cf81cc5-5264-4968-a1e8-9a16c1052e61` | `a270dfec-ceeb-4135-b846-0f6b3dd1dc2f` | `6e365e2e-e4f0-4217-b58a-8f44259a1877` |
| Edge | `2984bcb9-effb-4240-9ddb-7927ab9e272a` | `49f50961-198a-447a-8d90-48ca8744eb72` | `dcce845c-cd70-471c-8f34-d6c575a80c68` |
| Firefox | `02535dc2-bb3e-47d7-a8c1-bf4e588f4ac5` | `72afdb80-e129-4e4c-a70d-34df266af28c` | `3efe1a44-4870-419b-9eb3-88d7e3d52f4e` |

## Earlier interruptions

Before fresh sign-ins were staggered, Edge access passed on retry and Chromium also
experienced a navigation timeout. The earlier runs remain unsuccessful. The exact
server-side cause was not established. An initial throttled run stopped before completion.
A Windows wrapper interpreted the combined-tag pipe and interrupted a separate run.
After confirming the workers had exited, the recovery utility reclaimed the slots
and verified absence of the pending synthetic customer. The combined-tag reruns used
the local Playwright CLI directly. No interrupted run contributes to the final counts.
