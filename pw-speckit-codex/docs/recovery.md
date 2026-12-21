# Recover owned test data

Use this procedure only for the configured test environment. Stop new runs on the
account before manual recovery. The coordination directory is private and must be
writable only by trusted operators and runners. The journal contains synthetic identities
and endpoint details. Share only opaque references.

## Check the journal

From the repository root, run `npm run recover -- list`. This compiles the recovery
utility and lists unfinished references without contacting Saleor. During a live run
a pending or owned entry can be legitimate. Compare the attempt with the active
`slot-1/owner.json` and `slot-2/owner.json` under the configured coordination directory.
Review host, PID, worker, run ID, acquisition time and history. Do not remove directories.

## A completed attempt handed off cleanup

1. Verify the attempt has stopped and the reference has state `recovery`. Confirm the
   Dashboard, GraphQL endpoint and test account match the original run.
2. Correct access or connectivity problems. Use the exact reference from the private
   journal in `npm run recover -- intent <reference>`, replacing the placeholder.
3. The command acquires capacity, checks the marker, email, non-staff status and any
   stored ID, and reconciles only that record. Confirm a verified absence and run
   `npm run recover -- list` again. Keep the original failure in the report.

## An owner crashed while holding capacity

1. Confirm on the recorded host that the original process and browser tree have stopped.
   PID reuse, a disconnected machine or elapsed time alone cannot establish this.
   Leave the claim in place if uncertain.
2. Check the exact slot number and nonce in its owner file. Review every journal entry
   for that attempt before proceeding. No other operator may be recovering it.
3. Run `npm run recover -- slot <number> <nonce> --confirmed-stopped` with the verified
   values. This takes over the reservation, reconciles matching intents under it and
   moves the completed claim into history. Check the archive and remaining entries.

## Escalate uncertainty

If the journal is incomplete, ownership differs, a prior delete is unconfirmed or
a recovery marker is already present, stop. Preserve evidence and have the test
environment owner inspect the specific identity and logs. A missing permission,
failed lookup or timeout is never proof of absence. Do not issue another blind delete,
remove records by prefix or clear a busy slot by hand. A failed takeover stays reserved.
Resume certification only after the environment owner verifies reconciliation.
