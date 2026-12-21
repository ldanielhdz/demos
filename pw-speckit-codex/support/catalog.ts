export const browsers = ['chromium', 'edge', 'firefox'];
const cases = [
  ['US-01', '1.1', 'Staff can open Customers and access search and creation'],
  ['CM-01', '2.1', 'One new customer persists with the submitted identity'],
  ['CM-02', '1.2', 'Exact email lookup opens the expected customer'],
  ['CM-03', '2.2', 'Surname changes without changing ID or email'],
  ['CM-04', '2.3', 'Deleted customer is absent from search and storage'],
  ['CM-05', '1.3', 'Successful search yields no matching customer'],
  ['CM-06', '2.4', 'Duplicate rejected and original customer unchanged'],
  ['CM-07', '2.5', 'Cancellation leaves the customer unchanged'],
  ['CM-08', '2.6', 'One simulated rejection is visible without a success message'],
];

export const catalog = cases.map(([id, story, expected]) => ({
  id,
  story,
  expected,
  suite: id === 'US-01' ? 'User' : 'User / Customer Management',
  file:
    id === 'US-01'
      ? 'tests/user/access.spec.ts'
      : 'tests/user/customer-management/customer-crud.spec.ts',
  tags: /^US-01$|^CM-0[1-4]$/.test(id) ? ['@acceptance', '@regression'] : ['@regression'],
  mode: id === 'CM-08' ? 'simulated' : 'live',
}));

export function identify(title: string) {
  return catalog.find((c) => c.id === title.split(/\s+/)[0]);
}

export function select(args: string[], network = 'normal') {
  const projects = new Set<string>(),
    paths: RegExp[] = [];
  let include = /./,
    exclude: RegExp | undefined;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i],
      key = arg.split('=')[0];
    const value = () => (arg.includes('=') ? arg.slice(arg.indexOf('=') + 1) : (args[++i] ?? ''));
    if (key === '--project') projects.add(value());
    else if (key === '--grep' || key === '-g') include = new RegExp(value(), 'i');
    else if (key === '--grep-invert') exclude = new RegExp(value(), 'i');
    else if (!arg.startsWith('-')) paths.push(new RegExp(arg.replaceAll('\\', '/'), 'i'));
    else if (
      ['--retries', '--timeout', '--workers', '-j', '--output', '--reporter', '--config', '-c'].includes(
        key,
      )
    )
      value();
  }
  const selected = browsers.filter((b) => !projects.size || projects.has(b));
  if (network !== 'normal' && (network !== '3g' || !selected.includes('chromium'))) return [];
  return selected.flatMap((project) =>
    catalog
      .filter((c) => {
        const target = [project, c.file, c.suite, c.id, c.expected, ...c.tags].join(' ');
        return (
          (!paths.length || paths.some((p) => p.test(c.file))) &&
          include.test(target) &&
          !exclude?.test(target)
        );
      })
      .map((c) => project + '/' + c.id),
  );
}
