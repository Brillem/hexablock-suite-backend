import { describe, it } from 'vitest';
import { LevelSeederBuilder } from '../../support/builders/LevelSeederBuilder.js';

describe('LevelSeeder', () => {
  it('should_count_created_and_updated_levels_when_seeding_new_and_existing_files', async () => {
    // Arrange
    const builder = new LevelSeederBuilder()
      .givenExistingFitLevelInRepository(101)
      .givenValidFitLevelFile('seeds/levels/fit/101.json', 101)
      .givenValidFitLevelFile('seeds/levels/fit/102.json', 102)
      .givenValidSortLevelFile('seeds/levels/sort/201.json', 201);

    // Act
    await builder.whenSeeding('seeds/levels');

    // Assert
    builder
      .thenSummaryIs({ created: 2, updated: 1 })
      .thenStoredLevelCountIs(3)
      .thenRequestedDirectoryWas('seeds/levels');
  });

  it('should_include_file_path_in_error_when_level_mapper_rejects_an_invalid_file', async () => {
    // Arrange
    const failingPath = 'seeds/levels/fit/invalid-schema.json';
    const builder = new LevelSeederBuilder().givenLevelFileRejectedByMapper(failingPath);

    // Act
    await builder.whenSeeding();

    // Assert
    builder.thenErrorIncludesFilePath(failingPath);
  });

  it('should_include_file_path_in_error_when_put_level_use_case_rejects_domain_rules', async () => {
    // Arrange
    const failingPath = 'seeds/levels/fit/invalid-thresholds.json';
    const builder = new LevelSeederBuilder().givenLevelFileRejectedByUseCase(failingPath);

    // Act
    await builder.whenSeeding();

    // Assert
    builder.thenErrorIncludesFilePath(failingPath);
  });

  it('should_include_file_path_in_error_when_json_content_is_malformed', async () => {
    // Arrange
    const failingPath = 'seeds/levels/sort/corrupted.json';
    const builder = new LevelSeederBuilder().givenMalformedJsonFile(failingPath);

    // Act
    await builder.whenSeeding();

    // Assert
    builder.thenErrorIncludesFilePath(failingPath);
  });

  it('should_return_zero_counts_when_directory_has_no_json_files', async () => {
    // Arrange
    const builder = new LevelSeederBuilder();

    // Act
    await builder.whenSeeding('seeds/empty');

    // Assert
    builder
      .thenSummaryIs({ created: 0, updated: 0 })
      .thenStoredLevelCountIs(0)
      .thenRequestedDirectoryWas('seeds/empty');
  });
});
