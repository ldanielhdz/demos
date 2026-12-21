# Operator and report contract

## Selection

Use `npx playwright test` from the project root. The certification configuration
discovers only the [catalog](scenarios.md). Defaults select all cases and projects.

| Input | Meaning |
| --- | --- |
| `tests/user` | User access plus Customer Management |
| `tests/user/customer-management` | Only Customer Management |
| `--project=chromium`, `--project=edge`, `--project=firefox` | Select one or repeat for a union. Edge uses Chromium with channel `msedge`. |
| `--grep '@acceptance'` or `--grep '@regression'` | Match tagged tests. Combine both with one regular expression as shown in the quickstart. |
| `--grep 'CM-03'` | Run an individual case by stable ID. |
| `SALEOR_NETWORK` | Default `normal`. Value `3g` affects Chromium only. Reject invalid values or a 3G request without Chromium. |
| `SALEOR_COORDINATION_DIR` | Required absolute, private, existing coordination root, identical underlying storage for all runs sharing an account. No silent temporary fallback. |

Intersect suite, tag and project selection. Deduplicate on scenario and project.
Compare discovered tests to an independent versioned catalog. Fail empty selections
and unexpected omissions. Run IDs must be generated once per invocation and inherited
by all workers. Isolate Playwright output, auth and report directories by run ID.

## Admission protocol

Set `workers: 2` across projects. All Saleor fixtures depend on an automatic admission
fixture. Before any session, setup or case action, create one of two fixed directories
under the configured root using exclusive, nonrecursive creation. Reserve the root
for a single environment/account or share conservatively across accounts. A busy
slot means wait with bounded backoff. Other storage errors block before access.
Record a unique owner nonce, run, worker, host, process, attempt and acquisition time.
Include setup and teardown inside the reservation. Close contexts and finish cleanup
before verifying the nonce and atomically renaming the directory into unique history.
A retry queues anew. On uncertain release stop work and preserve the claim for recovery.

Use a separate admission timeout (proposed 120 seconds) and report queue delay apart
from execution. A timeout blocks the attempt. Neither CLI worker overrides nor retries
may bypass admission. Archive timestamps in UTC and require synchronized clocks for
cross-host interval comparisons. The two exclusive paths enforce the limit independently
of timestamps. See [recovery](saleor.md) for abandoned claims.

## Evidence and exits

Write sanitized `report.json` and `index.html` under `playwright-report/<run>/`.
The reporter receives the planned inventory and each attempt, including setup failures.
Persist step events incrementally so a worker crash leaves a partial recording.

- Run fields include schema version, run ID, safe command and filters, runtime and
  browser versions, selected and missing pairs, UTC bounds, totals, coverage and verdict.
- Follow the [data model](../data-model.md) for each attempt. Include tag list, browser,
  effective network profile, live or simulated mode, retry index, slot times, cleanup,
  ordered action timeline, expected and observed results and safe artifact links.
- Outcomes are passed, failed, blocked or skipped. Mark interrupted attempts incomplete.
  Causes are environment, product, test design or unknown. Classify only with evidence.
  A later pass preserves earlier attempts and marks the case intermittent.
- Record a timestamped, replayable sequence of allowlisted steps on every failure.
  Restrict raw video, screenshots and traces to private storage. Withhold unsafe
  captures, state why, and retain the safe timeline. Never serialize raw exceptions,
  environment values, headers, browser storage or unrelated customer details.
- Return nonzero on failures, intermittent cases, blocked or missing expected cases,
  empty selections, unresolved cleanup or missing evidence. A passing subset is a
  successful selection only. Full certification requires all 27 normal-profile pairs
  clean, including the three explicitly simulated checks. Report the 12 live CRUD
  verdicts separately. Supplemental 3G results cannot replace normal results.
