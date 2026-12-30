import { createApp } from './app';
import { loadConfig } from './config/env';
import { JsonRepository } from './repositories/jsonRepository';
import { DEMO, seedDatabase } from './services/seed';

const config = loadConfig();
const repo = await JsonRepository.open(config.dataFile, seedDatabase);
createApp(repo, config).listen(config.port, '0.0.0.0', () => {
  console.log(`Finora API on http://localhost:${config.port}/api/v1\nDemo login: ${DEMO.email} / ${DEMO.password}`);
});
