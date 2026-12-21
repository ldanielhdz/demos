# Saleor Customer Management Test Framework

This repository contains a Playwright and TypeScript test framework for
certifying a running Saleor installation. It validates the external Saleor
Dashboard and GraphQL service; Saleor application code is not maintained here.
The current scope is customer management, including Dashboard-based customer
create, read, update, and delete scenarios.

## Quick Start

Prerequisites: Node.js 26 LTS, a non-production Saleor environment, Microsoft
Edge, and a local `.env` configured with `SALEOR_DASHBOARD_URL`,
`SALEOR_USERNAME`, `SALEOR_PASSWORD`, and `SALEOR_GRAPHQL_URL`. Use
[.env.example](.env.example) as a reference. The
Dashboard login must be a staff user with `MANAGE_USERS`. GraphQL fixtures
derive a short-lived access token from the authenticated Dashboard session, so
a privileged `SALEOR_API_TOKEN` is not required.

Install dependencies and browser binaries, then check test discovery and types:

```powershell
npm ci
npx playwright install chromium firefox
npm run test:list
npm run typecheck
```

Run the full browser matrix or a tagged suite:

```powershell
npm test
npm run test:acceptance
npm run test:regression
```

To run a suite on a single browser, pass a project option, for example:

```powershell
npm run test:acceptance -- --project=chromium
```

Playwright runs headless by default. To see the browser windows
(`headless: false`), pass `--headed` after npm's `--` separator.
Run the regression suite in all browsers or in Chromium only with either command below.

```powershell
npm run test:regression -- --headed
npm run test:regression -- --headed --project=chromium
```

The npm test scripts exclude the `@seed` test. The seed remains available in
the test directory for Playwright tooling. Test runs can create or modify
customers in Saleor, so use a non-production environment. View the HTML report
with `npx playwright show-report`.

For browser setup, test-data safety, GraphQL boundaries, reporting, and the
test-authoring workflow, see the [test framework guide](docs/test-framework.md).
