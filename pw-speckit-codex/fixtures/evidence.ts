import { appendFileSync } from 'node:fs';
import type { TestInfo } from '@playwright/test';
import { Blocked } from '../support/settings';
import { eventPath } from '../support/run';

export const steps = [
  'admission',
  'authorization',
  'seed',
  'search',
  'open',
  'create',
  'edit',
  'delete',
  'cancel',
  'reject',
  'verify',
  'cleanup',
  'release',
] as const;
export type Step = (typeof steps)[number];
type Status = 'started' | 'passed' | 'failed' | 'blocked' | 'skipped';

export class Evidence {
  slot?: number;
  browserVersion?: string;
  constructor(private info: TestInfo) {}
  record(step: Step, status: Status, recovery?: string) {
    const event = {
      time: Date.now(),
      step,
      status,
      slot: this.slot,
      browserVersion: this.browserVersion,
      recovery,
      cause: status === 'blocked' ? 'environment' : status === 'failed' ? 'unknown' : undefined,
    };
    appendFileSync(eventPath(this.info.testId, this.info.retry), JSON.stringify(event) + '\n');
  }
  async check<T>(step: Step, action: () => Promise<T>): Promise<T> {
    this.record(step, 'started');
    try {
      const result = await action();
      this.record(step, 'passed');
      return result;
    } catch (error) {
      const ref =
        error instanceof Error
          ? /^Recovery required: ([a-f0-9-]{36})$/i.exec(error.message)?.[1]
          : undefined;
      this.record(step, error instanceof Blocked ? 'blocked' : 'failed', ref);
      throw error;
    }
  }
}
