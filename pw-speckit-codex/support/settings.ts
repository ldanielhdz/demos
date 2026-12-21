import { config } from 'dotenv';
import { statSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

export class Blocked extends Error {}

export function settings(env = process.env) {
  function required(key: string) {
    const value = env[key];
    if (!value?.trim()) throw new Blocked('Missing ' + key);
    return value;
  }
  function endpoint(key: string) {
    const url = URL.parse(required(key));
    if (
      !url ||
      !['https:', 'http:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      throw new Blocked('Invalid ' + key);
    return url.href;
  }
  const root = required('SALEOR_COORDINATION_DIR');
  if (!isAbsolute(root) || !statSync(root, { throwIfNoEntry: false })?.isDirectory())
    throw new Blocked('Coordination directory unavailable');
  return {
    root,
    dashboard: endpoint('SALEOR_DASHBOARD_URL'),
    graphql: endpoint('SALEOR_GRAPHQL_URL'),
    username: required('SALEOR_USERNAME'),
    password: required('SALEOR_PASSWORD'),
    token: required('SALEOR_API_TOKEN'),
  };
}
export type Settings = ReturnType<typeof settings>;
