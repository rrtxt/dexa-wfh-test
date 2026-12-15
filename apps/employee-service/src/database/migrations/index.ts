import type { MigrationInterface } from 'typeorm';
import { Init1797341249781 } from './1797341249781-Init.js';

// Every migration, oldest first. `npm run migration:generate` adds new ones here.
export const migrations: (new () => MigrationInterface)[] = [
  Init1797341249781,
];
