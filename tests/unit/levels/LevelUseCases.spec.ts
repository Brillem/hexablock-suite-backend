import { describe, it } from 'vitest';
import { LevelUseCaseBuilder } from '../../support/builders/LevelUseCaseBuilder.js';

describe('Level use cases', () => {
  it('should_list_levels_for_a_game_and_update_instant_when_query_is_valid', async () => {
    // Arrange
    const updatedSince = new Date('2026-03-04T05:06:07.000Z');
    const builder = new LevelUseCaseBuilder().givenTwoLevelsInRepository();

    // Act
    await builder.whenListingLevels({ gameId: 'fit', updatedSince });

    // Assert
    builder.thenListsConfiguredLevels().thenFindByGameWasCalledWith('fit', updatedSince);
  });

  it('should_return_the_requested_level_when_it_exists', async () => {
    // Arrange
    const builder = new LevelUseCaseBuilder();
    builder.givenLevelExists();

    // Act
    await builder.whenGettingLevel();

    // Assert
    builder.thenReturnsConfiguredLevel();
  });

  it('should_raise_level_not_found_when_the_requested_level_does_not_exist', async () => {
    // Arrange
    const builder = new LevelUseCaseBuilder().givenLevelDoesNotExist();

    // Act
    await builder.whenGettingLevel();

    // Assert
    builder.thenLevelNotFound();
  });

  it('should_mark_a_level_as_created_and_set_updated_at_when_it_does_not_exist', async () => {
    // Arrange
    const builder = new LevelUseCaseBuilder().givenFitLevelCanBeCreated();

    // Act
    await builder.whenPuttingFitLevel();

    // Assert
    builder
      .thenLevelWasCreatedAt(new Date('2026-02-03T04:05:06.000Z'))
      .thenExistenceWasCheckedForPutLevel();
  });

  it('should_mark_a_level_as_replaced_when_it_already_exists', async () => {
    // Arrange
    const builder = new LevelUseCaseBuilder().givenFitLevelAlreadyExists();

    // Act
    await builder.whenPuttingFitLevel();

    // Assert
    builder.thenLevelWasReplaced().thenExistenceWasCheckedForPutLevel();
  });

  it('should_not_check_existence_or_save_when_fit_rules_are_invalid', async () => {
    // Arrange
    const builder = new LevelUseCaseBuilder();

    // Act
    await builder.whenPuttingInvalidFitLevel();

    // Assert
    builder.thenValidationFailedFor('fit.scoring.maxMoves').thenExistenceWasNotChecked();
  });
});
