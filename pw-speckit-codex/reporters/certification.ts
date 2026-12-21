import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { steps, type Step } from '../fixtures/evidence';
import { browsers, catalog, identify, select } from '../support/catalog';
import { eventPath, reportDir, runId } from '../support/run';

const causes = ['environment', 'unknown', 'product', 'test design'];
const objectives: Record<Step, string> = {
  admission: 'Reserve capacity in the configured coordination directory',
  authorization: 'Confirm staff access and required permissions',
  seed: 'Prepare the disposable customer identity',
  search: 'Complete the customer search successfully',
  open: 'Open the expected customer',
  create: 'Submit the customer creation form',
  edit: 'Submit the surname change',
  delete: 'Confirm removal of the owned customer',
  cancel: 'Dismiss the removal prompt without deleting',
  reject: 'Confirm the expected rejection',
  verify: 'Compare the observed result with the case expectation',
  cleanup: 'Reconcile and clean up the owned identity',
  release: 'Return the reserved capacity',
};
const approved = (value: unknown, allowed: readonly string[]) =>
  typeof value === 'string' && allowed.includes(value) ? value : undefined;

// Never copy the input object, even when it originates from our own worker.
export function timeline(raw: string) {
  return raw.split('\n').flatMap((line) => {
    if (!line) return [];
    try {
      const e = JSON.parse(line);
      const step = approved(e.step, steps);
      const status = approved(e.status, ['started', 'passed', 'failed', 'blocked', 'skipped']);
      if (!step || !status || !Number.isSafeInteger(e.time)) return [];
      return [
        {
          time: new Date(e.time).toISOString(),
          step,
          status,
          objective: objectives[step as Step],
          slot: e.slot === 1 || e.slot === 2 ? e.slot : undefined,
          cause: approved(e.cause, causes),
          recovery:
            typeof e.recovery === 'string' && /^[a-f0-9-]{36}$/i.test(e.recovery)
              ? e.recovery
              : undefined,
          browserVersion:
            typeof e.browserVersion === 'string' && /^\d+(\.\d+){1,4}$/.test(e.browserVersion)
              ? e.browserVersion
              : undefined,
        },
      ];
    } catch {
      return [];
    } // The last write can be truncated if a worker dies.
  });
}

type Verdict = { key: string; outcome: string; cleanup: string; evidence: boolean };

export function summarize(expected: string[], attempts: Verdict[], invalid = false) {
  const missing = expected.filter((k) => !attempts.some((a) => a.key === k));
  const intermittent = expected.filter((k) => {
    const history = attempts.filter((a) => a.key === k);
    return history.at(-1)?.outcome === 'passed' && history.some((a) => a.outcome !== 'passed');
  });
  const totals = Object.fromEntries(
    ['passed', 'failed', 'blocked', 'skipped', 'interrupted'].map((outcome) => [
      outcome,
      attempts.filter((a) => a.outcome === outcome).length,
    ]),
  );
  const incomplete =
    invalid ||
    !expected.length ||
    !!missing.length ||
    attempts.some(
      (a) =>
        !expected.includes(a.key) ||
        !a.evidence ||
        ['blocked', 'skipped', 'interrupted'].includes(a.outcome),
    );
  const failed = incomplete || attempts.some((a) => a.outcome !== 'passed' || a.cleanup !== 'passed');
  const full =
    expected.length === catalog.length * browsers.length && process.env.SALEOR_NETWORK !== '3g';
  return {
    totals,
    missing,
    intermittent,
    coverage: incomplete ? 'incomplete' : full ? 'full' : 'partial',
    verdict: failed ? 'failed' : full ? 'certified' : 'selection passed',
  };
}

function details(test: TestCase) {
  const scenario = identify(test.title);
  const browser = approved(test.parent.project()?.name, browsers);
  if (!scenario || !browser) return;
  return { ...scenario, browser, key: browser + '/' + scenario.id };
}

function record(test: TestCase, result: TestResult) {
  const detail = details(test);
  if (!detail) return;
  const file = eventPath(test.id, result.retry);
  const log = timeline(existsSync(file) ? readFileSync(file, 'utf8') : '');
  const completed = (step: Step) => log.find((e) => e.step === step && e.status === 'passed');
  const failure = log.find((e) => e.status === 'blocked' || e.status === 'failed');
  const outcome = failure?.status ?? (result.status === 'timedOut' ? 'failed' : result.status);
  const admitted = completed('admission')?.time;
  const released = completed('release')?.time;
  const cleanup = log.filter((e) => e.step === 'cleanup').at(-1)?.status ?? 'missing';
  const evidence = !!log.length && (outcome !== 'passed' || !!(admitted && released));
  const network = detail.browser === 'chromium' && process.env.SALEOR_NETWORK === '3g' ? '3g' : 'normal';
  const pending = log
    .filter(
      (event, i) =>
        event.status === 'started' &&
        !log.slice(i + 1).some((other) => other.step === event.step && other.status !== 'started'),
    )
    .at(-1);
  const failedStep =
    failure?.step ??
    (outcome !== 'passed'
      ? (pending?.step ?? (log.length ? 'test execution' : 'worker startup'))
      : undefined);
  const error = result.error?.message ?? '';
  const reason =
    result.status === 'timedOut' || /timeout|timed out/i.test(error)
      ? 'timeout'
      : /strict mode violation/i.test(error)
        ? 'ambiguous control'
        : /expect\(|AssertionError/.test(error)
          ? 'assertion mismatch'
          : /net::ERR_|ECONN|ENOTFOUND/.test(error)
            ? 'connection failed'
            : /Target page, context or browser has been closed/.test(error)
              ? 'browser closed'
              : undefined;
  const objective = failure?.objective ?? pending?.objective;
  const stage = /getByText\(['"]Create customer/.test(error)
    ? 'creation action'
    : /getByText\(['"]Customers/.test(error)
      ? 'customer navigation'
      : /name=email|Sign in/.test(error)
        ? 'sign-in form'
        : undefined;
  const observed = failedStep
    ? [failedStep, outcome, reason, stage, objective && '— ' + objective].filter(Boolean).join(' ')
    : 'Passed';
  return {
    ...detail,
    network,
    outcome,
    evidence,
    cleanup,
    observed,
    failedStep,
    cause: failure?.cause ?? (failedStep ? 'unknown' : undefined),
    retry: result.retry,
    start: result.startTime.toISOString(),
    end: new Date(result.startTime.getTime() + result.duration).toISOString(),
    slot: log.find((e) => e.slot)?.slot,
    admitted,
    released,
    queueMs: admitted ? Date.parse(admitted) - Date.parse(log[0].time) : undefined,
    occupiedMs: admitted && released ? Date.parse(released) - Date.parse(admitted) : undefined,
    browserVersion: log.find((e) => e.browserVersion)?.browserVersion,
    withholdingReason: 'Raw captures may contain private data. Only reviewed step labels are published.',
    log,
  };
}

type Attempt = NonNullable<ReturnType<typeof record>>;
function html(attempts: Attempt[], summary: ReturnType<typeof summarize>, jsonPath = 'report.json') {
  // Only catalog constants, normalized dates, enumerated labels and numbers reach this view.
  const profiles = [...new Set(attempts.map((a) => a.network))].join(' / ');
  const firstFailure = attempts.findIndex((a) => a.outcome !== 'passed');
  const cards = browsers
    .map((browser) => {
      const rows = attempts.filter((a) => a.browser === browser);
      if (!rows.length) return '';
      const keys = new Set(rows.map((a) => a.key));
      const clean = [...keys].filter((key) =>
        rows
          .filter((a) => a.key === key)
          .every((a) => a.outcome === 'passed' && a.cleanup === 'passed' && a.evidence),
      ).length;
      return `<section><div>${browser === 'edge' ? 'Microsoft Edge' : browser === 'chromium' ? 'Chromium' : 'Firefox'}</div>
      <strong>${clean} / ${keys.size}</strong> cases passed
      <small>${rows[0].browserVersion ?? 'Version unavailable'} · ${rows[0].network}</small></section>`;
    })
    .join('');
  const rows = attempts
    .map((a, i) => {
      const clean = a.outcome === 'passed' && a.cleanup === 'passed' && a.evidence;
      const duration = a.occupiedMs === undefined ? '' : (a.occupiedMs / 1000).toFixed(1) + ' s';
      const steps = a.log
        .map(
          (e) => `<tr><td>${e.time.slice(11, 23)}</td><td>${e.objective}</td><td>${e.status}</td></tr>`,
        )
        .join('');
      return `<details id="case-${i}" ${clean ? '' : 'open'}>
      <summary><span class="badge ${clean ? 'pass' : 'issue'}">${a.outcome}</span>
      <span class="key">${a.key}</span> ${a.expected}
      <small>${a.mode} · attempt ${a.retry + 1} · ${a.network} ${duration}</small></summary>
      <div class="detail"><p>${a.suite} · ${a.tags.join(' ')} · Story ${a.story}</p>
      <p><b>Expected</b> ${a.expected}</p><p><b>Observed</b> ${a.observed}</p>
      <p><b>Cleanup</b> ${a.cleanup} · <b>Evidence</b> ${a.evidence ? 'recorded' : 'incomplete'}
      ${a.cause ? ' · Cause ' + a.cause : ''}</p>
      <small>${a.start} · Slot ${a.slot ?? 'unassigned'} · Queue ${a.queueMs ?? 'unknown'} ms</small>
      <table><thead><tr><th>UTC</th><th>Step</th><th>Status</th></tr></thead><tbody>${steps}</tbody></table>
      <small>${a.withholdingReason}</small></div></details>`;
    })
    .join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Saleor customer certification · ${summary.verdict}</title>
    <style>
    *{box-sizing:border-box}body{font:16px/1.5 system-ui,sans-serif;margin:0;background:#f5f7fa;color:#182a42}
    main{max-width:1080px;margin:auto;padding:32px 4% 72px}a{color:#1557a1}
    nav,header,.cards{display:flex;flex-wrap:wrap;gap:16px;align-items:center}nav{justify-content:space-between}
    h1{font-size:clamp(22px,4vw,34px);line-height:1.1;margin:26px 0 12px}h2{font-size:20px;margin-top:32px}
    .cards{margin:24px 0}.cards section{flex:1 1 200px;padding:18px;border:1px solid #d7dfe8;border-radius:12px;background:white}
    strong{font-size:24px;display:inline-block;margin:6px 0}small{display:block;color:#51647b;overflow-wrap:anywhere}
    details{background:white;border:1px solid #d7dfe8;border-radius:9px;margin:8px 0}
    summary{padding:16px;cursor:pointer}summary:hover{background:#f0f6ff}summary small{margin-top:6px}
    .badge{display:inline-block;padding:3px 10px;border-radius:6px;font-size:14px;font-weight:650;margin-right:8px}
    .pass{color:#085c47;background:#dbf5ea}.issue{color:#962e1e;background:#ffe4dc}
    .key,td:first-child{font:14px monospace}.key{display:inline-block;margin-right:8px;font-weight:600}
    .detail{padding:0 16px 18px;overflow:auto}table{border-collapse:collapse;width:100%;margin:14px 0}
    th,td{text-align:left;border-bottom:1px solid #e0e7ef;padding:8px}th{background:#f5f7fa}
    </style></head><body><main>
    <nav><b>Saleor / User / Customer Management</b><a href="${jsonPath}">View JSON</a></nav>
    <header><h1>Customer certification</h1><span class="badge ${['failed', 'awaiting completion'].includes(summary.verdict) ? 'issue' : 'pass'}">${summary.verdict}</span></header>
    <small>${summary.coverage} coverage · ${profiles || 'No network results'} · Run ${runId}</small>
    <div class="cards">${cards}</div>
    <p>${Object.entries(summary.totals)
      .map(([key, n]) => n + ' ' + key)
      .join(' · ')}</p>
    <p>Missing: ${summary.missing.join(', ') || 'none'}. Intermittent: ${summary.intermittent.join(', ') || 'none'}.</p>
    ${firstFailure >= 0 ? '<a href="#case-' + firstFailure + '">First failure</a>' : ''}
    <h2>Review attempts</h2>${rows || '<p>No cases ran. Check filters and prerequisites.</p>'}
    </main></body></html>`;
}

export default class Certification implements Reporter {
  private attempts: Attempt[] = [];
  private expected: string[] = [];
  private invalid = false;
  private manifest = {};
  private listing = process.argv.includes('--list');
  printsToStdio() {
    return true;
  }

  onBegin(config: FullConfig, suite: Suite) {
    const discovered = suite.allTests();
    if (this.listing) {
      for (const test of discovered) console.log(details(test)?.key);
      console.log('Total: %d tests', discovered.length);
      return;
    }
    const args = process.argv.slice(3);
    this.expected = select(args, process.env.SALEOR_NETWORK);
    const found = new Set<string>();
    for (const test of discovered) {
      const d = details(test);
      if (
        !d ||
        found.has(d.key) ||
        !this.expected.includes(d.key) ||
        d.tags.some((tag) => !test.tags.includes(tag))
      )
        this.invalid = true;
      if (d) found.add(d.key);
    }
    this.invalid ||= found.size !== this.expected.length;
    const filters = args.flatMap((a) => {
      if (
        /^(tests\/user(\/customer-management)?|--project=(chromium|edge|firefox)|--grep|-g|--(?:retries|workers)=\d+)$/.test(
          a,
        )
      )
        return [a];
      if (/^(@acceptance(\|@regression)?|@regression|CM-0[1-8]|US-01)$/.test(a) || a === 'CM-0[1-8]')
        return ["'" + a + "'"];
      return ['[other filter]'];
    });
    this.manifest = {
      schema: 1,
      runId,
      account: 'configured staff',
      selected: this.expected,
      command: [
        args.includes('@acceptance|@regression') ? 'node node_modules/playwright/cli.js' : 'npx playwright',
        'test', ...filters,
      ].join(' '),
      versions: { node: process.version, playwright: config.version },
      start: new Date().toISOString(),
    };
    mkdirSync(reportDir, { recursive: true });
    writeFileSync(join(reportDir, 'manifest.json'), JSON.stringify(this.manifest, null, 2), {
      flag: 'wx',
    });
    this.checkpoint();
  }

  onError() {
    this.invalid = true;
  }
  onTestEnd(test: TestCase, result: TestResult) {
    const attempt = record(test, result);
    if (attempt) {
      this.attempts.push(attempt);
      this.checkpoint();
      console.log(attempt.key, attempt.observed);
    } else this.invalid = true;
  }

  private checkpoint(result?: FullResult) {
    // A terminated runner must never leave a passing certification on disk.
    const summary = summarize(this.expected, this.attempts, this.invalid || !result);
    if (!result) summary.verdict = 'awaiting completion';
    else if (result.status !== 'passed') summary.verdict = 'failed';
    const crud = this.attempts
      .filter((a) => /^CM-0[1-4]$/.test(a.id))
      .map((a) => ({
        key: a.key,
        retry: a.retry,
        outcome: a.outcome,
      }));
    const report = {
      ...this.manifest,
      ...summary,
      end: result ? new Date().toISOString() : null,
      crud,
      attempts: this.attempts,
    };
    try {
      for (const [file, content] of [
        ['report.json', JSON.stringify(report, null, 2)],
        ['index.html', html(this.attempts, summary)],
      ]) {
        const path = join(reportDir, file);
        writeFileSync(path + '.tmp', content);
        renameSync(path + '.tmp', path);
      }
      if (result) {
        // show-report serves the parent directory. Publish atomically so overlapping
        // runs never mix one run's HTML with another run's JSON.
        const pending = join(reportDir, 'latest.html.tmp');
        writeFileSync(pending, html(this.attempts, summary, runId + '/report.json'));
        renameSync(pending, join(reportDir, '..', 'index.html'));
        console.log('View the latest results with npx playwright show-report');
        console.log(summary.verdict, join(reportDir, 'index.html'));
      }
      return summary.verdict;
    } catch {
      this.invalid = true;
      console.error('Unable to persist safe report');
      return 'failed';
    }
  }

  async onEnd(result: FullResult) {
    if (!this.listing && this.checkpoint(result) === 'failed') return { status: 'failed' as const };
  }
}
