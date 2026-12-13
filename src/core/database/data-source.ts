import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { entities } from './entities';

const postgresPort = process.env.POSTGRES_PORT;
if (!postgresPort) {
  throw new Error('Missing required environment variable: POSTGRES_PORT');
}

export default new DataSource({
  type: 'postgres',
  host: process.env.POSTGRES_HOST,
  port: parseInt(postgresPort, 10),
  username: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
  entities,
  migrations: ['src/core/database/migrations/**/*.ts'],
  migrationsTableName: 'migrations',
  migrationsTransactionMode: 'each',
});
