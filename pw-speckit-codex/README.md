# Saleor Customer Management tests

This Playwright and TypeScript suite checks how staff create, find, update, and
delete customers in the Saleor Dashboard. It runs nine cases each in Chromium,
Microsoft Edge, and Firefox. GraphQL supports setup, persistence checks, and
cleanup. One case simulates a rejected update.

## Quick start

Use the latest Node.js LTS and install Microsoft Edge. From the project root, run
these commands in PowerShell to install dependencies and list the 27 tests.

```powershell
npm ci
npx playwright install chromium firefox
npx playwright test --list
```

**Live tests create and delete synthetic customers.** Use an authorized Saleor
test environment. Follow [Prepare the runner](docs/running-tests.md#prepare-the-runner)
to configure your local `.env` from [.env.example](.env.example). All runs sharing
an account must use the same `SALEOR_COORDINATION_DIR` to enforce the two-test limit.

## Watch tests in a browser

Playwright runs headless by default. Add **`--headed`** to turn headless mode off
(`headless: false`) for one run. This opens a visible browser window without changing
[playwright.config.ts](playwright.config.ts).

To watch a single customer lookup in Chromium, run

```powershell
npx playwright test --project=chromium --grep CM-02 --headed
```

To watch the five acceptance cases one at a time, use `--workers=1`. Replace
`chromium` with `edge` or `firefox` to switch browsers.

```powershell
npx playwright test --project=chromium --grep '@acceptance' --headed --workers=1
```

To watch the full suite across all three browsers, run

```powershell
npx playwright test --headed
```

Omit `--headed` to run in the background. Use `--list` to preview the selected
cases without opening a browser or contacting Saleor.

## View results

Open the latest completed report with

```powershell
npx playwright show-report
```

Expand an attempt to review its steps and cleanup status. Press Ctrl+C in the
terminal to stop the report server.

## Documentation

| Guide | What you'll find |
| --- | --- |
| [Running tests](docs/running-tests.md) | Environment setup, suite and tag filters, Chromium 3G settings, and report history |
| [Certification results](docs/certification.md) | Recorded browser versions, coverage, results, and known limitations |
| [Recovery](docs/recovery.md) | How to check for unfinished cleanup and recover a slot after a worker stops |
