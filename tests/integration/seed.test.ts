import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';
import { SeedIntegrationBuilder } from '../support/builders/SeedIntegrationBuilder.js';

describe('Level seeding with PostgreSQL 16', () => {
  let builder: SeedIntegrationBuilder | undefined;

  function getBuilder(): SeedIntegrationBuilder {
    if (!builder) {
      throw new Error('Seed integration setup did not initialize its builder.');
    }
    return builder;
  }

  beforeAll(async () => {
    builder = await SeedIntegrationBuilder.create();
  });

  afterEach(async () => {
    await getBuilder().cleanup();
  });

  afterAll(async () => {
    await builder?.close();
  });

  it('should_seed_fit_and_sort_levels_idempotently_when_executed_twice', async () => {
    // Arrange
    const seed = await getBuilder().givenSeedDirectoryWithFitAndSortLevels();

    // Act
    await seed.whenSeedingDirectory();

    // Assert
    seed.thenSummaryIs({ created: 2, updated: 0 }).thenTrackedDatabaseCountIs(2);
    await seed.thenAllTrackedLevelsExistInDatabase();

    // Act
    await seed.whenSeedingDirectory();

    // Assert
    seed.thenSummaryIs({ created: 0, updated: 2 }).thenTrackedDatabaseCountIs(2);
    await seed.thenAllTrackedLevelsExistInDatabase();
  });

  it('should_ignore_index_json_without_error_when_seeding_directory', async () => {
    // Arrange
    const seed = await getBuilder().givenSeedDirectoryWithFitAndSortLevels({
      includeIndexJson: true,
    });

    // Act
    await seed.whenSeedingDirectory();

    // Assert
    seed.thenSummaryIs({ created: 2, updated: 0 }).thenTrackedDatabaseCountIs(2);
    await seed.thenAllTrackedLevelsExistInDatabase();
  });
});
