import { mkdir, open, readFile, rename, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import { emptyDatabase, type Database } from '../types/domain';

/**
 * Single-process JSON store.
 *
 * - Writes are serialised through a promise queue, so read-modify-write cycles never interleave.
 * - Each write mutates a private draft. If the mutator throws, or the disk write fails,
 *   the draft is discarded and neither memory nor disk changes (all-or-nothing).
 * - The file is replaced atomically: write temp file, fsync, rename over the original.
 *
 * Run only ONE server process per data file.
 */
export class JsonRepository {
  private state: Database = emptyDatabase();
  private queue: Promise<unknown> = Promise.resolve();

  private constructor(private readonly file: string) {}

  static async open(file: string, seed: () => Database): Promise<JsonRepository> {
    const repo = new JsonRepository(file);
    try {
      // Files written by an earlier version lack newer collections; start them empty.
      repo.state = { ...emptyDatabase(), ...(JSON.parse(await readFile(file, 'utf8')) as Database) };
    } catch (error) {
      // Only a missing file may be seeded. A corrupt file must never be silently overwritten.
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      const initial = seed();
      await repo.persist(initial);
      repo.state = initial;
    }
    return repo;
  }

  /** Returns a copy of committed data. */
  read<T>(selector: (db: Database) => T): T {
    return structuredClone(selector(this.state));
  }

  transaction<T>(mutator: (draft: Database) => T): Promise<T> {
    const run = this.queue.then(async () => {
      const draft = structuredClone(this.state);
      const result = mutator(draft);
      await this.persist(draft);
      this.state = draft;
      return structuredClone(result);
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async persist(db: Database): Promise<void> {
    await mkdir(dirname(this.file), { recursive: true });
    const temp = `${this.file}.${process.pid}.tmp`;
    try {
      const handle = await open(temp, 'w', 0o600);
      try {
        await handle.writeFile(JSON.stringify(db));
        await handle.sync();
      } finally {
        await handle.close();
      }
      await rename(temp, this.file);
    } catch (error) {
      await rm(temp, { force: true });
      throw error;
    }
  }
}
