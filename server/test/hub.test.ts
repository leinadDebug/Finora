import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { balanceWith, splitEvenly } from '../src/services/operations';
import { key, startServer } from './helpers';

describe('feature operations', () => {
  let s: Awaited<ReturnType<typeof startServer>>;
  before(async () => { s = await startServer(); await s.signIn(); });
  after(async () => { await s.stop(); });

  const balance = async () => (await s.call('GET', '/accounts')).body[0].balanceMinor as number;
  const hub = async () => (await s.call('GET', '/hub')).body;
  const run = (name: string, body: unknown, k?: string) => s.call('POST', `/hub/${name}`, body, k ? key(k) : {});
  const ledgerOk = () => s.repo.read((db) => {
    const a = db.accounts[0];
    const sum = db.transactions.reduce((n, t) => n + (t.direction === 'in' ? t.amountMinor : -t.amountMinor), 0);
    assert.equal(a.openingBalanceMinor + sum, a.balanceMinor);
    return null;
  });

  it('needs a key for money and applies it once', async () => {
    const start = await balance();
    assert.equal((await run('bill.pay', { billId: 'bill-power', amountMinor: 4_320_000 })).status, 400);
    const a = await run('bill.pay', { billId: 'bill-power', amountMinor: 4_320_000 }, 'bill-1');
    const b = await run('bill.pay', { billId: 'bill-power', amountMinor: 4_320_000 }, 'bill-1');
    assert.equal(a.status, 201);
    assert.equal(b.status, 200);
    assert.equal(a.body.id, b.body.id);
    assert.equal((await run('bill.pay', { billId: 'bill-power', amountMinor: 4_320_000 }, 'bill-2')).body.error.code, 'ALREADY_PAID');
    assert.equal(await balance(), start - 4_320_000);
    ledgerOk();
  });

  it('leaves everything untouched when a payment is refused', async () => {
    const start = await balance();
    const goals = (await hub()).goals;
    assert.equal((await run('goal.move', { goalId: 'goal-japan', amountMinor: 900_000_000, direction: 'add' }, 'goal-big')).status, 422);
    assert.equal((await run('goal.move', { goalId: 'goal-japan', amountMinor: 900_000_000, direction: 'withdraw' }, 'goal-out')).status, 422);
    assert.deepEqual((await hub()).goals, goals);
    assert.equal(await balance(), start);
  });

  it('splits kobo exactly and settles a group once', async () => {
    assert.deepEqual(Object.values(splitEvenly(100, ['a', 'b', 'c'])), [34, 33, 33]);
    const group = (await hub()).groups[0];
    assert.equal(balanceWith(group, 'ben-rachel'), 3_200_000);
    const start = await balance();
    assert.equal((await run('group.settle', { groupId: 'grp-trip', memberId: 'ben-rachel' }, 'settle-1')).status, 201);
    assert.equal((await run('group.settle', { groupId: 'grp-trip', memberId: 'ben-rachel' }, 'settle-2')).body.error.code, 'SETTLED');
    assert.equal(await balance(), start + 3_200_000);
    ledgerOk();
  });

  it('keeps investing, conversion, loans and cash-out on the ledger', async () => {
    for (const [name, body] of [
      ['invest.buy', { symbol: 'MSFT', amountMinor: 5_000_000 }],
      ['convert', { currency: 'USD', amountMinor: 15_500_000, direction: 'buy' }],
      ['loan.borrow', { amountMinor: 2_000_000 }],
      ['cashout', { bankId: 'bank-gtb', amountMinor: 1_000_000, instant: true }],
    ] as const) assert.equal((await run(name, body, `op-${name.replace('.', '-')}`)).status, 201, name);
    assert.equal((await run('loan.borrow', { amountMinor: 100 }, 'loan-again')).body.error.code, 'LOAN_OPEN');
    assert.equal((await hub()).wallets.USD, 25_000 + 10_000);
    assert.equal((await run('invest.sell', { symbol: 'MSFT', amountMinor: 900_000_000 }, 'oversell')).status, 422);
    ledgerOk();
  });

  it('verifies a manually linked bank', async () => {
    const bank = (await run('bank.link', { name: 'UBA', type: 'Savings', accountNumber: '1234567890', instant: false })).body;
    assert.equal((await run('bank.verify', { bankId: bank.id, first: 1, second: 2 })).body.verified, false);
    assert.equal((await run('bank.verify', { bankId: bank.id, first: 45, second: 32 })).body.verified, true);
  });

  it('rounds up card purchases and honours card controls', async () => {
    const start = await balance();
    const buy = (k: string) => s.call('POST', '/cards/card-demo/purchases', { merchant: 'Shop', category: 'shopping', amountMinor: 250_000 }, key(k));
    assert.equal((await buy('round-1')).status, 201);
    assert.equal(await balance(), start - 300_000);
    await run('flag.set', { key: 'online', value: false });
    assert.equal((await buy('round-2')).body.error.code, 'CARD_CONTROL');
    ledgerOk();
  });

  it('rejects unknown operations and fields', async () => {
    assert.equal((await run('constructor', {})).status, 404);
    assert.equal((await run('flag.set', { key: 'online', value: true, admin: true })).status, 400);
  });
});
