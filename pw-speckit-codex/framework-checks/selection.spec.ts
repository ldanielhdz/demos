import { test, expect } from '@playwright/test';
import { select, browsers } from '../support/catalog';

test('projects intersect paths and tag unions without duplicates', () => {
  expect(select([])).toHaveLength(27);
  for (const project of browsers) {
    const base = ['tests/user', '--project=' + project];
    expect(select([...base, '-g', '@acceptance'])).toHaveLength(5);
    expect(select([...base, '--grep', '@regression'])).toHaveLength(9);
    expect(select([...base, '--project', project, '--grep=@acceptance|@regression'])).toHaveLength(9);
    expect(select(['tests/user/customer-management', '--project', project])).toHaveLength(8);
  }
  expect(select(['--project=edge', '--project=chromium', '-g', 'CM-03'])).toHaveLength(2);
  expect(select(['--grep', 'CM-0[1-8]'])).toHaveLength(24);
  expect(select(['--grep', 'NO-SUCH-SCENARIO'])).toEqual([]);
  expect(select(['--project=edge'], '3g')).toEqual([]);
});
