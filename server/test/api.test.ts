import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, it } from 'node:test';
import { key, startServer } from './helpers';

describe('API', () => {
  let s: Awaited<ReturnType<typeof startServer>>;
  before(async () => { s = await startServer(); });
  after(async () => { await s.stop(); });

  const balance = async () => (await s.call('GET', '/accounts')).body[0].balanceMinor as number;

  /** Every balance must equal opening balance plus the signed sum of its history. */
  const assertLedger = () => s.repo.read((db) => {
    for (const a of db.accounts) {
      const sum = db.transactions.filter((t) => t.accountId === a.id).reduce((n, t) => n + (t.direction === 'in' ? t.amountMinor : -t.amountMinor), 0);
      assert.equal(a.openingBalanceMinor + sum, a.balanceMinor);
    }
    assert.equal(new Set(db.transactions.map((t) => t.reference)).size, db.transactions.length);
    return null;
  });

  it('rejects anonymous access and bad credentials', async () => {
    assert.equal((await s.call('GET', '/accounts')).status, 401);
    assert.equal((await s.call('POST', '/auth/login', { email: 'demo@finora.app', password: 'nope' })).status, 401);
  });

  it('signs in the demo user without exposing the password hash', async () => {
    const res = await s.signIn();
    assert.equal(res.status, 200);
    assert.equal(res.body.user.firstName, 'Divan');
    assert.equal(res.body.user.passwordHash, undefined);
    assert.equal(await balance(), 245_608_000);
    assertLedger();
  });

  it('transfers once, with a unique reference and consistent balance', async () => {
    const before = await balance();
    const body = { beneficiaryId: 'ben-rachel', amountMinor: 1_200_050, note: 'Test' };
    const first = await s.call('POST', '/transfers', body, key('t-one'));
    const replay = await s.call('POST', '/transfers', body, key('t-one'));
    assert.equal(first.status, 201);
    assert.equal(replay.status, 200);
    assert.equal(replay.headers.get('idempotent-replayed'), 'true');
    assert.equal(replay.body.reference, first.body.reference);
    assert.equal(await balance(), before - 1_200_050);
    assert.equal(first.body.balanceAfterMinor, before - 1_200_050);
    assertLedger();
  });

  it('rejects a reused key with a different payload', async () => {
    const res = await s.call('POST', '/transfers', { beneficiaryId: 'ben-rachel', amountMinor: 999, note: '' }, key('t-one'));
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'IDEMPOTENCY_CONFLICT');
  });

  it('applies ten simultaneous duplicates exactly once', async () => {
    const before = await balance();
    const body = { beneficiaryId: 'ben-musa', amountMinor: 500_000, note: '' };
    const all = await Promise.all(Array.from({ length: 10 }, () => s.call('POST', '/transfers', body, key('t-burst'))));
    assert.equal(all.filter((r) => r.status === 201).length, 1);
    assert.equal(new Set(all.map((r) => r.body.id)).size, 1);
    assert.equal(await balance(), before - 500_000);
    assertLedger();
  });

  it('never overdraws under concurrency', async () => {
    const start = await balance();
    const amountMinor = Math.floor(start / 3) + 1;
    const all = await Promise.all(Array.from({ length: 5 }, (_, i) => s.call('POST', '/transfers', { beneficiaryId: 'ben-jenna', amountMinor, note: '' }, key(`drain-${i}`))));
    assert.equal(all.filter((r) => r.status === 201).length, 2);
    assert.ok(all.filter((r) => r.status === 422).every((r) => r.body.error.code === 'INSUFFICIENT_FUNDS'));
    assert.equal(await balance(), start - 2 * amountMinor);
    assertLedger();
  });

  it('validates amounts, keys and bodies', async () => {
    const before = await balance();
    for (const amountMinor of [0, -100, 10.5, '100', 1e12]) {
      const res = await s.call('POST', '/transfers', { beneficiaryId: 'ben-rachel', amountMinor, note: '' }, key(`bad-${String(amountMinor).replace(/\W/g, '')}`));
      assert.equal(res.status, 400, String(amountMinor));
    }
    assert.equal((await s.call('POST', '/deposits', { amountMinor: 100, source: 'bank' })).status, 400);
    assert.equal((await s.call('POST', '/deposits', { amountMinor: 100, source: 'bank', balanceMinor: 1 }, key('extra'))).status, 400);
    assert.equal(await balance(), before);
  });

  it('adds money and settles a payment request only once', async () => {
    const before = await balance();
    assert.equal((await s.call('POST', '/deposits', { amountMinor: 5_000_000, source: 'bank' }, key('dep-1'))).status, 201);
    const request = await s.call('POST', '/payment-requests', { beneficiaryId: 'ben-chris', amountMinor: 250_000, note: 'Fuel' }, key('req-1'));
    assert.equal(await balance(), before + 5_000_000, 'a request alone moves no money');
    const path = `/payment-requests/${request.body.id}/simulate-payment`;
    assert.equal((await s.call('POST', path)).body.status, 'paid');
    assert.equal((await s.call('POST', path)).status, 409);
    assert.equal(await balance(), before + 5_250_000);
    assertLedger();
  });

  it('enforces card freeze and limits', async () => {
    const buy = (amountMinor: number, k: string) => s.call('POST', '/cards/card-demo/purchases', { merchant: 'Test shop', category: 'shopping', amountMinor }, key(k));
    await s.call('PATCH', '/cards/card-demo', { status: 'frozen' });
    assert.equal((await buy(1000, 'buy-frozen')).body.error.code, 'CARD_FROZEN');
    await s.call('PATCH', '/cards/card-demo', { status: 'active', perTransactionLimitMinor: 5000 });
    assert.equal((await buy(6000, 'buy-over')).body.error.code, 'CARD_LIMIT');
    assert.equal((await buy(4000, 'buy-okay')).status, 201);
    assert.equal((await s.call('PATCH', '/cards/card-demo', { perTransactionLimitMinor: 999_000_000 })).status, 400);
    assertLedger();
  });

  it('filters and pages history', async () => {
    const all = (await s.call('GET', '/transactions?limit=5')).body;
    assert.equal(all.items.length, 5);
    assert.equal(all.nextOffset, 5);
    assert.ok((await s.call('GET', '/transactions?direction=in')).body.items.every((t: { direction: string }) => t.direction === 'in'));
    assert.ok((await s.call('GET', '/transactions?q=netflix')).body.total >= 1);
    assert.equal((await s.call('GET', '/transactions?from=2000-01-01&to=2000-01-02')).body.total, 0);
  });

  it('manages beneficiaries, keeping history after delete', async () => {
    const body = { name: 'Ada Lovelace', username: 'ada', bankName: 'GTBank', accountNumber: '0123456789' };
    const made = await s.call('POST', '/beneficiaries', body);
    assert.equal(made.body.accountLast4, '6789');
    assert.equal(made.body.accountNumber, undefined);
    assert.equal((await s.call('POST', '/beneficiaries', body)).status, 409);
    assert.equal((await s.call('DELETE', `/beneficiaries/${made.body.id}`)).status, 204);
    assert.equal((await s.call('POST', '/transfers', { beneficiaryId: made.body.id, amountMinor: 100, note: '' }, key('gone-1'))).status, 404);
  });

  it('persists committed state to disk', async () => {
    const onDisk = JSON.parse(await readFile(s.file, 'utf8'));
    assert.equal(onDisk.accounts[0].balanceMinor, await balance());
  });

  it('revokes the session on logout', async () => {
    assert.equal((await s.call('POST', '/auth/logout')).status, 204);
    assert.equal((await s.call('GET', '/accounts')).status, 401);
  });
});
