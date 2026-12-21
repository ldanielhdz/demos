# Saleor customer certification

Run commands in PowerShell from the project root. This framework creates and deletes
synthetic non-staff customers on a live test installation. Use an authorized test tenant
where mail to the reserved example.invalid domain cannot leave the test environment.

## Prepare the runner

Use the latest Node LTS and Microsoft Edge. Check the registry version against the
lockfile before certification. If they differ, update the dependency and lockfile in
a reviewed change and install the matching browsers.

```powershell
node -p "process.version + ' ' + process.release.lts"
npm ci
npm view @playwright/test dist-tags.latest
npx playwright --version
npx playwright install chromium firefox
npm run typecheck
npm run test:framework
npx playwright test --list
```

The offline checks include a local Chromium network diagnostic. They do not sign in to
Saleor. Discovery lists 27 tests. The starter example and agent seed are excluded.

Create a local `.env` from [.env.example](../.env.example) only if one does not already
exist. Supply Dashboard URL, username and password, plus GraphQL URL and API token
for the same environment. Staff and service identities need customer management
permission. Use trusted endpoints and private storage. Process variables take precedence.

Set `SALEOR_COORDINATION_DIR` to an existing absolute path. On one workstation, run
`New-Item -ItemType Directory -Force .saleor-slots` and use the output of
`(Resolve-Path .saleor-slots).Path`. Give every invocation for this account the same
directory, including other checkouts. Across machines, provision one restricted shared
filesystem with coherent exclusive directory creation and same-volume atomic rename.
Validate contention and synchronized clocks before enabling distributed runs. Independent
local directories on different hosts cannot enforce the account limit.

Fresh logins reserve separate start seconds under the coordination root to avoid
simultaneous credential submissions. This keeps cached sessions and customer actions
parallel. Worker-specific authentication files under `playwright/.auth/` are removed
on normal worker shutdown. Protect any files left after a hard interruption.

## Select coverage

| Command | Expected initial results |
| --- | --- |
| `npx playwright test tests/user --project=chromium --grep @acceptance` | Access and four customer operations |
| `npx playwright test tests/user/customer-management --project=edge --grep @regression` | Eight customer cases in Microsoft Edge |
| `npx playwright test --project=firefox --grep @regression` | Nine cases, including access |
| `npx playwright test --project=chromium --grep CM-03` | One surname update with its own customer |
| `npx playwright test` | Nine cases on each of three browsers |

For the union, run `node node_modules/playwright/cli.js test --grep '@acceptance|@regression'`.
Calling the local CLI directly keeps Windows command shims from interpreting the pipe.
Repeat `--project` for multiple
browsers. Do not override the reporter during certification. A single project can
succeed as a selection. Only the complete normal matrix can earn certification.

For a separate throttled run, use a new shell or restore the previous setting afterward.

```powershell
$previous = $env:SALEOR_NETWORK
try {
  $env:SALEOR_NETWORK = '3g'
  npx playwright test --project=chromium --grep '@acceptance'
} finally {
  $env:SALEOR_NETWORK = $previous
}
```

Chromium applies 400 ms latency and 50,000 bytes per second in each direction before
navigation. Edge, Firefox and independent service requests remain unthrottled.
The two admission slots include setup, browser actions, verification and teardown.
An attempt waiting longer than 120 seconds is blocked. Verify the owner before
[recovering capacity](recovery.md).

## Read results

From the project root, open the latest completed run with

```powershell
npx playwright show-report
```

The server displays the sanitized certification report, including failed runs.
Press Ctrl+C to stop it. Discovery and runs in progress leave the previous result
available. To open a specific run, use `npx playwright show-report playwright-report/<run>`
with its run ID.

Open the printed `playwright-report/<run>/index.html` and expand an attempt to read
its ordered action recording. The sibling `report.json` includes the selected pairs,
times, browser versions, cleanup and retry history. CM-08 is a simulated rejection.
The reporter saves both files after each attempt. A report marked **awaiting completion**
with a null end time is provisional. If the runner stopped, review the coordination
journal before restarting and keep the incomplete run separate from the rerun.
The 12 live CRUD pairs are listed separately. A failed attempt followed by a pass is
intermittent and keeps a nonzero exit. Blocked cases, empty selections, omitted pairs,
unresolved cleanup and missing evidence also prevent a clean pass.

The timeline excludes page contents, passwords, headers and raw errors. Keep the local
`test-results/`, authentication cache and coordination journal private. Share only
reviewed sanitized reports. Review the failed step and expected result before assigning
a cause. Use the Playwright healer for test design faults. Rerun that case alone and
then the full CLI matrix. Record application and environment problems separately.

## Extend coverage

Start from the [scenario catalog](../specs/001-validate-saleor-customers/contracts/scenarios.md).
Use the Playwright MCP planner to confirm the UI and generator to draft saved tests.
Keep all selectors in pages, use the shared test export and add each new stable ID to
`support/catalog.ts`. Keep component and feature groups separately selectable. Recheck
counts, independent execution, cleanup and evidence before expanding certification.
