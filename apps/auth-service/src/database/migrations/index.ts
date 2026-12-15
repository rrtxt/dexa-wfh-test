import type { MigrationInterface } from 'typeorm';
import { Init1797341267367 } from './1797341267367-Init.js';

// Every migration, oldest first. `npm run migration:generate` adds new ones here.
export const migrations: (new () => MigrationInterface)[] = [
  Init1797341267367,
];
