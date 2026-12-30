import { rm } from 'node:fs/promises';
import { loadConfig } from './config/env';
import { JsonRepository } from './repositories/jsonRepository';
import { DEMO, seedDatabase } from './services/seed';

const { dataFile } = loadConfig();
await rm(dataFile, { force: true });
await JsonRepository.open(dataFile, seedDatabase);
console.log(`Seeded ${dataFile}\nDemo login: ${DEMO.email} / ${DEMO.password}\nRestart the API if it is running.`);
