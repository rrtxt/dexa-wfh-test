import type { DataSourceOptions } from 'typeorm';
import { User } from '../auth.entity.js';
import { RefreshToken, RevokedTokenFamily } from '../refresh-token.entity.js';
import { migrations } from './migrations/index.js';

/** Shared by the Nest module and the TypeORM CLI (data-source.ts), so both see the same schema. */
export function databaseOptions(env: (key: string) => string | undefined): DataSourceOptions {
  return {
    type: 'mysql',
    host: env('DB_HOST'),
    port: Number(env('DB_PORT') ?? 3306),
    username: env('DB_USER'),
    password: env('DB_PASSWORD'),
    database: env('AUTH_DB_NAME'),
    entities: [User, RefreshToken, RevokedTokenFamily],
    // Imported, not globbed: the rspack build is a single bundle with no migration files beside it.
    migrations,
    synchronize: false,
    timezone: 'Z',
    extra: {
      allowPublicKeyRetrieval: env('DB_ALLOW_PUBLIC_KEY_RETRIEVAL') === 'true',
    },
  };
}
