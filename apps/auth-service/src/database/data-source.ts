// Entry point for the TypeORM CLI only (see scripts/migration.mjs); the app never imports it.
import { DataSource } from 'typeorm';
import { databaseOptions } from './database.options.js';

try { process.loadEnvFile(); } catch { /* no .env: use the environment as is */ }

export default new DataSource(databaseOptions((key) => process.env[key]));
