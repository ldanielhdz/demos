import { test, expect } from '@playwright/test';
import { catalog, identify } from '../support/catalog';

test('catalog has unique ownership and exactly five acceptance cases', () => {
  expect(new Set(catalog.map((c) => c.id)).size).toBe(9);
  expect(catalog.filter((c) => c.tags.includes('@acceptance'))).toHaveLength(5);
  expect(catalog.every((c) => c.tags.includes('@regression'))).toBeTruthy();
  expect(catalog.filter((c) => c.mode === 'simulated').map((c) => c.id)).toEqual(['CM-08']);
  expect(catalog.filter((c) => c.suite === 'User').map((c) => c.id)).toEqual(['US-01']);
  for (const c of catalog) expect(identify(c.id + ' example')).toEqual(c);
  expect(identify('CM-010')).toBeUndefined();
});
