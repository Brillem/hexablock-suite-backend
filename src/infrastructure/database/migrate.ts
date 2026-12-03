import 'dotenv/config';
import { MigrationRunner } from './MigrationRunner.js';
import { PostgresDatabaseClient } from './PostgresDatabaseClient.js';

async function migrate(): Promise<void> {
  const connectionUrl = process.env.DATABASE_URL;
  if (!connectionUrl) {
    throw new Error('DATABASE_URL must be set to run database migrations.');
  }

  const databaseClient = new PostgresDatabaseClient(connectionUrl);
  try {
    await databaseClient.connect();
    await new MigrationRunner(databaseClient).run();
    console.info('Database migrations completed.');
  } finally {
    await databaseClient.disconnect();
  }
}

await migrate();
