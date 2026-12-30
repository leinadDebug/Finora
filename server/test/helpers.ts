import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/app';
import { JsonRepository } from '../src/repositories/jsonRepository';
import { DEMO, seedDatabase } from '../src/services/seed';

export async function startServer(now?: Date) {
  const dir = await mkdtemp(join(tmpdir(), 'finora-'));
  const file = join(dir, 'db.json');
  const repo = await JsonRepository.open(file, () => seedDatabase(now));
  const server = createApp(repo, { port: 0, dataFile: file, sessionDays: 1 }).listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
  let token = '';
  const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null };
  };
  const signIn = async () => {
    const res = await call('POST', '/auth/login', DEMO);
    token = res.body.token;
    return res;
  };
  const stop = async () => {
    server.close();
    await rm(dir, { recursive: true, force: true });
  };
  return { repo, file, call, signIn, stop };
}
export const key = (value: string) => ({ 'idempotency-key': value.padEnd(8, '0') });
