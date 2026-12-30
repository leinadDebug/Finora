import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { JsonRepository } from '../src/repositories/jsonRepository';
import { spendingAnalytics } from '../src/services/analytics';
import { post } from '../src/services/ledger';
import { seedDatabase } from '../src/services/seed';

const fresh = async () => {
  const dir = await mkdtemp(join(tmpdir(), 'finora-unit-'));
  const file = join(dir, 'db.json');
  return { dir, file, repo: await JsonRepository.open(file, () => seedDatabase()) };
};

describe('repository', () => {
  it('rolls back memory and disk when a mutation throws', async () => {
    const { dir, file, repo } = await fresh();
    const before = await readFile(file, 'utf8');
    await assert.rejects(repo.transaction((db) => {
      post(db, 'user-demo', { direction: 'out', kind: 'transfer', category: 'transfer', amountMinor: 100, title: 'x' });
      throw new Error('crash mid-write');
    }));
    assert.equal(await readFile(file, 'utf8'), before);
    assert.equal(repo.read((db) => db.accounts[0].balanceMinor), 245_608_000);
    assert.deepEqual(await readdir(dir), ['db.json']);
    await repo.transaction(() => null); // the queue still works after a failure
  });

  it('serialises concurrent writes without losing any', async () => {
    const { repo } = await fresh();
    await Promise.all(Array.from({ length: 25 }, () => repo.transaction((db) => void (db.accounts[0].monthlyBudgetMinor += 1))));
    assert.equal(repo.read((db) => db.accounts[0].monthlyBudgetMinor), 45_000_025);
  });

  it('refuses to overwrite a corrupt data file', async () => {
    const { file } = await fresh();
    await writeFile(file, '{ truncated');
    await assert.rejects(JsonRepository.open(file, () => seedDatabase()));
    assert.equal(await readFile(file, 'utf8'), '{ truncated');
  });
});

describe('seed and analytics', () => {
  for (const iso of ['2026-12-23T16:00:00Z', '2027-01-01T00:30:00Z', '2027-03-31T12:00:00Z']) {
    it(`is consistent when seeded on ${iso}`, () => {
      const now = new Date(iso);
      const db = seedDatabase(now);
      assert.ok(db.transactions.every((t) => t.balanceAfterMinor > 0 && new Date(t.createdAt) <= now));
      const a = spendingAnalytics(db, 'user-demo', undefined, now);
      assert.equal(a.series.current.at(-1), a.spentMinor);
      assert.equal(a.categories.reduce((n, c) => n + c.amountMinor, 0), a.spentMinor);
    });
  }
});
