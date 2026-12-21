# Quickstart: Saleor Customer Management Certification

This guide describes validation commands for the framework after implementation.
Do not run mutating scenarios until the permission preflight succeeds.

## Prerequisites

1. Use Node.js **26.15.1 LTS** or the latest approved Node 26 LTS patch.
2. Install locked dependencies:

   ```powershell
   npm ci
   ```

3. Install Playwright's Chromium and Firefox binaries:

   ```powershell
   npx playwright install chromium firefox
   ```

   Microsoft Edge is a branded browser channel and is not downloaded by
   default. Verify stable Edge is installed; if it is missing, use
   `npx playwright install msedge` after reviewing the installer note that it
   installs Edge at the operating system's global browser location.
4. Configure the Dashboard address, staff login, and GraphQL endpoint in the
   local `.env` file. Never copy credential values into this guide or commit
   them.
5. The Dashboard login must be a staff user with `MANAGE_USERS`. The GraphQL
   fixture derives short-lived API access from the authenticated Dashboard
   session and checks this permission before customer operations. A separate
   `SALEOR_API_TOKEN` is not required.

## Validate the Framework

List test cases without contacting Saleor:

```powershell
npx playwright test --list
```

Type-check the framework:

```powershell
npx tsc --noEmit
```

Run acceptance tests on all browser projects in one runner process. The
configuration caps the complete run at two workers:

```powershell
npx playwright test --grep "@acceptance" --project=chromium --project=edge --project=firefox --workers=2
```

Run regression tests on all projects:

```powershell
npx playwright test --grep "@regression" --project=chromium --project=edge --project=firefox --workers=2
```

Run one browser project when narrowing an investigation:

```powershell
npx playwright test --grep "@acceptance" --project=chromium --workers=2
npx playwright test --grep "@regression" --project=edge --workers=2
npx playwright test --grep "@regression" --project=firefox --workers=2
```

All projects run without throttling by default. Set `PW_FAST_3G=1` to enable
Fast 3G for Chromium only. Do not launch separate browser commands
concurrently against the same Saleor environment.

## Expected Results

- The permission preflight succeeds before any test-owned customer is created.
- Each selected test reports independently for each selected browser project.
- No more than two tests run at once.
- A passing run produces terminal results and an HTML report. Failed tests
  retain a trace and screenshot under ignored run-output directories.
- Customer cleanup removes only records owned by the current test. A failed
  preflight or cleanup is reported explicitly; it is not converted into a
  success-shaped result.

View the HTML report after a run:

```powershell
npx playwright show-report
```
