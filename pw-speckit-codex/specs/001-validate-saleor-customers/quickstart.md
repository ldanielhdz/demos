# Validation guide — Saleor Customer Management

These are target commands for the implemented framework. The current starter tests
do not provide these capabilities. Run in PowerShell from the repository root.

## Prepare

1. Use an authorized disposable-data environment and a safe test email domain.
   Provision staff and service permissions and the five private values in the
   [Saleor contract](contracts/saleor.md). Keep `.env` and auth files out of Git.
2. Provide the private coordination directory in [runner settings](contracts/runner.md)
   to all processes sharing the account. For a single Windows machine, set the following
   to a pre-provisioned path. For multiple hosts use the same verified shared storage.
3. Install the latest Node LTS, ensure Microsoft Edge is installed, then verify the
   lockfile and browser dependencies. Resolve version drift before certification.

```powershell
$env:SALEOR_COORDINATION_DIR = 'C:\SaleorQA\customer-slots'
node -p "process.version + ' ' + process.release.lts"
npm ci
npm view @playwright/test dist-tags.latest
npx playwright --version
npx playwright install chromium firefox
npx tsc -p ts.config.json --noEmit
npx playwright test --list
```

Expect 27 discovered case/browser pairs, excluding seed and sample tests. Discovery
must work without signing in or creating data. Verify the versions against the
[research decisions](research.md).

## Exercise selection and isolation

```powershell
npx playwright test tests/user --project=chromium --grep '@acceptance'
npx playwright test tests/user/customer-management --project=edge --grep '@regression'
node node_modules/playwright/cli.js test --project=firefox --grep '@acceptance|@regression'
npx playwright test --project=chromium --grep 'CM-03'
npx playwright test --grep 'NO-SUCH-SCENARIO'
```

Expect 5, 8, 9 and 1 initial attempts respectively, then a nonzero empty selection.
For each of the three projects repeat both individual tag selections at User scope.
Expect 5 acceptance or 9 regression cases. Run CM-01 through CM-04 separately and
compare their stored and visible outcomes against the [catalog](contracts/scenarios.md).
No case requires a prior run. Confirm cleanup using the private ownership journal.

## Validate overlap, retries and recovery

Open two shells with identical coordination settings. Start these runs together, one
per shell. Keep both run IDs.

```powershell
npx playwright test --project=edge --grep '@acceptance' --retries=1
npx playwright test --project=firefox --grep '@regression'
```

Review slot history across both runs. Sort admission and release events by time,
processing releases first on ties. The active count must never exceed two and must
return to zero after normal teardown. Require observed contention. Repeat with
controlled faults using the planned offline framework diagnostics.

```powershell
npm run test:framework
```

This proposed script runs isolated runner checks against test doubles, outside the
certification report. Require these outcomes before live use.

- Three competing attempts, delayed cleanup, retry and worker interruption respect
  the two slots. Unavailable coordination blocks. A crashed claim cannot expire into reuse.
- Denied sign-in and permission failures block mutations. A failed lookup cannot prove
  deletion. Duplicate and uncertain writes never trigger blind replay.
- A failing first attempt followed by success remains intermittent with both timelines.
  Simulated secrets and unrelated customer details are absent from shared artifacts.
  Missing browser, unsafe capture and cleanup failure produce explicit report entries.
- Exercise the same cleanup path after an induced assertion failure on an owned synthetic
  record in a controlled test environment. Verify absence and unchanged control data.
  Simulate blocked cleanup and follow the [recovery procedure](contracts/saleor.md).

## Certify and inspect

```powershell
$env:SALEOR_NETWORK = '3g'
try { npx playwright test --project=chromium --grep '@acceptance' }
finally { Remove-Item Env:SALEOR_NETWORK -ErrorAction SilentlyContinue }
npx playwright test
```

Verify the throttled run records the [3G profile](research.md) and compare a controlled
uncached transfer against normal conditions. The final normal run must report three
browsers separately, 27 initial pairs, 12 live CRUD verdicts and three simulated cases.
Open `playwright-report/<run>/index.html` or inspect the adjacent `report.json`.
Use the [report contract](contracts/runner.md) to interpret failures. Never publish
private traces, session state or the ownership journal.
