# Phase 0 research — Saleor Customer Management

The [specification](spec.md) and [constitution](../../.specify/memory/constitution.md)
set the scope. These decisions resolve the design questions before implementation.

## Runtime and discovery

**Decision** — Use strict TypeScript with the latest Node.js LTS and stable Playwright Test.
Local observations were Node 26.15.1 (LTS), Playwright 1.66.1, TypeScript 7.1.2 and
dotenv 18.0.10. Check [Node releases](https://nodejs.org/en/about/previous-releases)
and the registry stable tag at implementation and before certification. Update deliberately,
commit the lockfile and install matching browsers. Record resolved versions per run.

**Rationale** — The repository already has these packages. Its strict `ts.config.json`
needs explicit selection and broader includes. Use `tsc -p ts.config.json --noEmit`.
Restrict certification discovery to `tests/user/` so example and MCP seed files stay out.

**Alternatives considered** — Floating installations on every run undermine reproduction.
Copying the sample configuration would count WebKit and omit actual Edge. Use the
[Edge channel](https://playwright.dev/docs/browsers) and verify its presence.

## Cross-run admission

**Decision** — Set two workers overall and place an automatic, test-scoped admission
fixture ahead of all Saleor work. Use two named slot directories in one operator-provisioned
coordination root shared by every process using the account. Require atomic exclusive
directory creation and same-volume rename with coherent visibility. Use a private local
directory for a single host or a qualified shared filesystem across hosts. Verify these
semantics with competing processes before enabling a new execution topology.

**Rationale** — [Playwright parallelism](https://playwright.dev/docs/test-parallel)
controls one invocation. The spec also covers simultaneous invocations. The two paths
cap admission independently of browser count. Archive the occupied directory on release,
including owner and start/end times, to preserve evidence. Confirm worker termination
before recovery. Never steal a slot on elapsed time alone.

**Alternatives considered** — One worker per browser still allows three. Expiring leases
can admit a third active process during a pause. A central database can coordinate hosts
without shared storage but adds an external service. Block incompatible runners pending
a reviewed alternative. No Saleor infrastructure changes are needed.

## Sessions and customer ownership

**Decision** — Reuse private [authentication state](https://playwright.dev/docs/auth)
per run, worker and project. Start a fresh context per attempt. Exercise a fresh login
in the general access case. Validate reuse against the protected view and renew stale
state once before writes. Pair owned records with a durable intent before sending a save.

**Rationale** — The previous read-only exploration confirmed sign-in, list, search,
creation fields and a successful query on Saleor 3.23.49. It did not establish mutation
permissions or exact edit and delete controls. Check these with the MCP planner on
disposable data during implementation. Verify the deployed schema against
[customerCreate](https://docs.saleor.io/api-reference/users/mutations/customer-create),
[user](https://docs.saleor.io/api-reference/users/queries/user) and
[customerDelete](https://docs.saleor.io/api-reference/users/mutations/customer-delete).
Use [fixture teardown](https://playwright.dev/docs/test-fixtures) and a separate recovery path.

**Alternatives considered** — Suite-wide shared customers break standalone execution.
Deleting by email prefix risks unrelated records. A second CRUD suite through GraphQL
would bypass the Dashboard and violate the constitution.

## Browser evidence and simulation

**Decision** — Use a Chromium-only [CDP session](https://playwright.dev/docs/api/class-cdpsession)
before navigation with [Network.emulateNetworkConditionsByRule](https://chromedevtools.github.io/devtools-protocol/tot/Network/#method-emulateNetworkConditionsByRule).
Choose a reproducible 3G simulation of 400 ms latency and 50,000 bytes/s in each direction
for all URLs. Verify application on a controlled resource. This is a project profile,
not a measurement of carrier performance. Use a case-local [route](https://playwright.dev/docs/mock)
to reject only the intended update, with a response shaped like the deployed operation.

**Rationale** — Browser traffic can be constrained without delaying fixture requests.
Explicit operation matching prevents a simulated response from satisfying a real lookup.

**Alternatives considered** — Fixed sleeps cannot model bandwidth. Global endpoint mocks
would intercept authentication and unrelated customer requests.

## Selection and reporting

**Decision** — Use [CLI filtering](https://playwright.dev/docs/test-cli) over file paths,
project names and tags. A [custom reporter](https://playwright.dev/docs/test-reporters)
joins the expected case inventory with individual attempts. Record allowlisted step events
from the start, retaining a replayable timeline even on the first failure. Keep sensitive
raw captures out of shared reports.

**Rationale** — The current first-retry tracing misses initial failures. A retry can pass
without explaining the original failure. Dashboard captures may include unrelated accounts.

**Alternatives considered** — A final pass count loses retries and missing coverage.
Publishing an unfiltered HTML report can disclose request headers and page content.
Use sanitized HTML and JSON with deliberate failure and privacy checks.

All design questions are resolved. Environment readiness and actual CRUD results remain
execution checks in the [quickstart](quickstart.md).
