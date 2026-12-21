# Saleor integration and recovery contract

## Inputs and authorization

Load local `.env` without overriding injected settings. Require `SALEOR_DASHBOARD_URL`,
`SALEOR_USERNAME`, `SALEOR_PASSWORD`, `SALEOR_GRAPHQL_URL` and `SALEOR_API_TOKEN`.
Validate settings without logging values. Confirm both endpoints identify the intended
test environment. Restrict staff credentials to the configured Dashboard sign-in
and send the bearer token only to the configured GraphQL endpoint using a separate
request context. Reject unexpected redirects. Never put the token in browser storage.

Within an admitted attempt, validate staff access and the authorization required by
the case before changing data. Check the protected Dashboard and effective
`MANAGE_USERS` permission for staff and the service principal during setup. Handle
user and app tokens according to the deployed schema. If permission cannot be
established, block affected writes. Record denial separately from UI design failures.

Store reusable state in `playwright/.auth/<run>/<project>/<worker>.json` with private
access. Check cookie, local storage and, if used, IndexedDB restoration in a new
context. Scope any required session storage restoration to the Dashboard origin.
Never reuse a context, or let one worker overwrite another worker's state.

## Direct GraphQL boundary

| Purpose | Request and result contract |
| --- | --- |
| Prepare | Before creation, journal a random attempt-specific email and matching name marker. Check nonexistence. Use `customerCreate(input:)` only to seed a non-staff prerequisite. Omit invitation options. Capture returned ID, email, names and staff flag. |
| Verify | Use `user(id:)` for known IDs and `user(email:)` for exact identity reconciliation. Check exact matches in the list when uniqueness matters. Compare ID, email, first name, last name and `isStaff`. |
| Clean up | Re-read and verify ownership, non-staff status, stable ID and synthetic identity immediately before `customerDelete(id:)`. Confirm that the authorized ID lookup now returns null. Skip already verified absence. |

Confirm field availability against the target schema during implementation. Require a
successful transport, valid response shape, no top-level errors and no mutation errors.
Missing fields, access failures and timeouts never prove absence. Require a known-good
authorized lookup before interpreting null. Bound retries to read-only reconciliation.
Never invoke a direct update to implement or verify a Dashboard edit.

## Mock and recovery

For CM-08, intercept the Dashboard request only in that isolated context. Match endpoint,
observed operation and owned ID. Return the expected customer update error payload.
Pass unrelated operations through. Reject unexpected batch shapes before sending the
target update, assert the interception count, and remove the route in teardown.
Keep cleanup on the separate live request context.

For an interrupted write, check the durable intent and look up the unique email.
Validate the marker, non-staff identity, expected environment and prior absence. If
ownership is certain, persist the recovered ID and reconcile the intended outcome
before cleaning up. Quarantine ambiguous matches and suppress blind mutation retries.
A retry may begin with new data only after reconciliation. Release a normal slot after
cleanup or durable handoff of unresolved work. Recovery itself requires a slot.

For a crashed owner, stop its process tree and confirm termination before taking over
the reserved slot. Reconcile its journal under that reservation. Archive the slot only
after documenting the outcome. When termination cannot be established keep it occupied.
Never run bulk deletion or use prefix matches as authority.
