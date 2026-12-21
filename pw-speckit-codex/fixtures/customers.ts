import { randomUUID } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';
import { Saleor, type Customer } from './graphql';
import { assertOwner, reconcile, save, type Intent } from '../support/recovery';

export class Customers {
  private readonly service: Saleor;
  private readonly ref = randomUUID();
  private intent?: Intent;
  private authorized = false;
  readonly firstName = 'Test' + this.ref.slice(0, 8);
  readonly lastName = 'Customer';
  readonly email = 'pw-' + this.ref + '@example.invalid';
  get id() {
    return this.intent?.id ?? '';
  }

  constructor(
    request: APIRequestContext,
    private settings: { graphql: string; token: string; root: string },
    private attempt: string,
  ) {
    this.service = new Saleor(request, settings);
  }

  async preflight() {
    this.authorized = false;
    await this.service.preflight().catch(() => {
      throw new Error('Customer service access unavailable');
    });
    this.authorized = true;
  }

  async unused() {
    if (!this.authorized || this.intent) throw new Error('Missing access or existing intent');
    if (await this.service.lookup({ email: this.email })) throw new Error('Synthetic address in use');
  }

  async beginCreate() {
    await this.unused();
    this.intent = {
      attempt: this.attempt,
      ref: this.ref,
      graphql: this.settings.graphql,
      email: this.email,
      firstName: this.firstName,
      lastName: this.lastName,
      state: 'pending',
      id: '',
      operation: 'create',
    };
    save(this.settings.root, this.intent);
  }

  private bind(record: Customer) {
    if (!this.intent) throw new Error('No creation intent');
    assertOwner(this.intent, record);
    this.intent.id = record.id;
    this.intent.state = 'owned';
    save(this.settings.root, this.intent);
  }

  async seed() {
    await this.beginCreate();
    const { email, firstName, lastName } = this;
    this.bind(await this.service.seed({ email, firstName, lastName }));
    await this.verify();
  }

  async verify(lastName = this.lastName) {
    if (!this.intent) throw new Error('No customer to verify');
    const record = await this.service.lookup(this.id ? { id: this.id } : { email: this.email });
    if (!record || record.lastName !== lastName) throw new Error('Unexpected persisted customer');
    this.bind(record);
    const byEmail = await this.service.lookup({ email: this.email });
    if (!byEmail || byEmail.id !== this.id) throw new Error('Unexpected persisted identity');
  }

  async absent() {
    if (!this.intent || !this.id) throw new Error('Missing customer identity');
    await this.preflight();
    if (
      (await this.service.lookup({ id: this.id })) ||
      (await this.service.lookup({ email: this.email }))
    )
      throw new Error('Customer still present');
    this.intent.state = 'absent';
    save(this.settings.root, this.intent);
  }

  async cleanup() {
    if (this.intent) await reconcile(this.service, this.settings.root, this.intent);
  }
}
