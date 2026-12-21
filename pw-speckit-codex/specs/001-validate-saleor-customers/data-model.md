# Phase 1 data model

These are framework records. Saleor retains its existing customer model.

| Record | Identity and fields | Relationship and validation |
| --- | --- | --- |
| Suite | component, optional feature, display path | User owns access and contains Customer Management. Each case has one home. |
| Scenario | stable ID, story, suite, tags, evidence mode, expected steps | Unique ID from the [scenario catalog](contracts/scenarios.md). At least one approved tag. |
| Run | run ID, account alias, requested filters, expected case/browser pairs, versions, command, start/end UTC | One immutable manifest created before execution. No credentials. Deduplicate pairs before scheduling. |
| Attempt | run ID, scenario ID, project, retry index, network, request/admission/end times, slot, step log, verdict, cause, cleanup | One per execution. Retry index starts at zero. A second attempt never overwrites an earlier one. |
| Slot | account namespace, ordinal 1 or 2, owner nonce, host, process, attempt key, timestamps | At most one owner per ordinal. Waiting attempts have no slot and no Saleor access. |
| Customer intent | attempt key, unique synthetic email, ownership marker, expected names, optional Saleor ID, state | Persist privately before a create. Bind a single verified non-staff ID. Never rebind to a different record. |
| Evidence | attempt key, ordered timestamped steps, expected and actual outcomes, safe artifact references, withholding reason | One or more events per attempt. Limit shared content to approved labels and synthetic aliases. |
| Recovery entry | intent key, last verified identity, operation, failure class, resolution | Private, durable until reconciliation. Report only an opaque reference. |

## State transitions

- **Run** moves from planned to running to complete or incomplete. Compare distinct
  observed and expected pairs. An empty selection or omitted required browser cannot
  earn full certification. Preserve functional failures separately from coverage gaps.
- **Attempt** moves from queued to admitted, setup, exercise, verification, cleanup and
  finished. A queue timeout blocks before admission. After admission, any failure goes
  through cleanup. Record the original verdict and cleanup outcome independently.
  A subsequent pass after failure marks the case intermittent. See [report rules](contracts/runner.md).
- **Slot** moves from available to claimed to archived. A crashed or partially written
  claim remains occupied until recovery. Only its owner or a verified recovery operator
  can archive it. Never use the worker index as proof of ownership.
- **Customer** moves from planned to pending creation to owned, then verified absent
  after UI deletion or fixture cleanup. Updates preserve identity. Cancellation and
  rejected duplicates leave the original unchanged. An uncertain write moves to
  reconciliation before retry. A lookup failure or mismatch creates a recovery entry.
- **Session** moves from absent to authenticated to reusable or expired. Discard a
  rejected state and authenticate once inside the slot. A second denial blocks the case.
  A fresh browser context is required even with a valid cached session.

## Integrity boundaries

Keep the private ownership journal outside Playwright's auto-cleared output paths.
Write the operation intent before the request, then persist the ID when available.
Use the same verified identity for assertions, cleanup and recovery. Never infer
ownership from a result's position. Delete expired run-local session files after use.
Archive slot history separately from shared reports. Only the sanitized report may be
distributed. Guard recovery with the [Saleor boundary](contracts/saleor.md).
