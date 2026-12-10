import 'dotenv/config';
import path from 'node:path';
import { SQLLevelRepositoryAdapter } from '../../adapters/persistence/sql/SQLLevelRepositoryAdapter.js';
import { AuthorizationCommandServiceDecorator } from '../../application/aspects/AuthorizationCommandServiceDecorator.js';
import { PutLevelUseCase } from '../../application/use-cases/PutLevelUseCase.js';
import { FitLevelValidator } from '../../domain/levels/FitLevelValidator.js';
import { SortLevelValidator } from '../../domain/levels/SortLevelValidator.js';
import { FsLevelFileSource } from './FsLevelFileSource.js';
import { LevelSeeder } from './LevelSeeder.js';
import { PostgresDatabaseClient } from './PostgresDatabaseClient.js';

async function seed(): Promise<void> {
  const connectionUrl = process.env.DATABASE_URL;
  if (!connectionUrl) {
    throw new Error('DATABASE_URL must be set to run database seeding.');
  }

  const seedDirectory = process.argv[2]
    ? path.resolve(process.cwd(), process.argv[2])
    : path.resolve(process.cwd(), 'seeds/levels');

  const databaseClient = new PostgresDatabaseClient(connectionUrl);
  try {
    await databaseClient.connect();
    const levelRepository = new SQLLevelRepositoryAdapter(databaseClient);
    const putLevelUseCase = new PutLevelUseCase<unknown>(levelRepository, [
      new FitLevelValidator(),
      new SortLevelValidator(),
    ]);
    const putLevelService = new AuthorizationCommandServiceDecorator(putLevelUseCase, ['admin']);
    const seeder = new LevelSeeder(new FsLevelFileSource(), putLevelService);
    const summary = await seeder.seedFromDirectory(seedDirectory);
    console.info(
      `Database seeding completed from '${seedDirectory}': created=${summary.created}, updated=${summary.updated}.`,
    );
  } finally {
    await databaseClient.disconnect();
  }
}

await seed();
