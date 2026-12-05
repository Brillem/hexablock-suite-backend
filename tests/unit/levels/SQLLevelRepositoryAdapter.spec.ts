import { describe, it } from 'vitest';
import { SQLLevelRepositoryAdapterBuilder } from '../../support/builders/SQLLevelRepositoryAdapterBuilder.js';

describe('SQLLevelRepositoryAdapter', () => {
  it('should_map_levels_when_a_game_has_stored_level_rows', async () => {
    // Arrange
    const builder = new SQLLevelRepositoryAdapterBuilder().givenOrderedFitLevelRows();

    // Act
    await builder.whenLevelsAreFoundByGame();

    // Assert
    builder.thenReturnsConfiguredLevels();
  });

  it('should_return_an_empty_list_when_a_game_has_no_stored_levels', async () => {
    // Arrange
    const builder = new SQLLevelRepositoryAdapterBuilder().givenNoLevelRows();

    // Act
    await builder.whenLevelsAreFoundByGame();

    // Assert
    builder.thenReturnsConfiguredLevels();
  });

  it('should_filter_only_levels_updated_after_the_given_instant_when_listing', async () => {
    // Arrange
    const updatedSince = new Date('2026-03-04T05:06:07.000Z');
    const builder = new SQLLevelRepositoryAdapterBuilder().givenNoLevelRows();

    // Act
    await builder.whenLevelsAreFoundByGame('fit', updatedSince);

    // Assert
    builder.thenReturnsConfiguredLevels().thenListQueryFiltersStrictlyAfter(updatedSince);
  });

  it('should_return_a_mapped_level_when_its_game_and_id_exist', async () => {
    // Arrange
    const builder = new SQLLevelRepositoryAdapterBuilder().givenSingleFitLevelRow();

    // Act
    await builder.whenLevelIsFoundById('fit', 1);

    // Assert
    builder.thenReturnsConfiguredLevel();
  });

  it('should_return_null_when_a_level_row_does_not_exist', async () => {
    // Arrange
    const builder = new SQLLevelRepositoryAdapterBuilder().givenNoLevelRows();

    // Act
    await builder.whenLevelIsFoundById();

    // Assert
    builder.thenLevelDoesNotExist();
  });

  it('should_report_level_existence_when_a_matching_row_is_stored', async () => {
    // Arrange
    const builder = new SQLLevelRepositoryAdapterBuilder().givenLevelExistsRow(true);

    // Act
    await builder.whenLevelExistenceIsChecked();

    // Assert
    builder.thenExistenceIs(true);
  });

  it('should_upsert_a_level_using_parameterized_jsonb_when_saving', async () => {
    // Arrange
    const builder = new SQLLevelRepositoryAdapterBuilder();

    // Act
    await builder.whenLevelIsSaved();

    // Assert
    builder.thenSavedLevelMatchesConfiguredLevel().thenSaveUsesParameterizedUpsert();
  });

  it('should_raise_an_explicit_error_when_save_returns_no_row', async () => {
    // Arrange
    const builder = new SQLLevelRepositoryAdapterBuilder();

    // Act
    await builder.whenSaveReturnsNoRows();

    // Assert
    builder.thenSaveFailureIsExplicit();
  });

  it('should_propagate_database_errors_when_query_fails', async () => {
    // Arrange
    const error = new Error('database unavailable');
    const builder = new SQLLevelRepositoryAdapterBuilder().givenDatabaseRejects(error);

    // Act
    await builder.whenLevelsAreFoundByGame();

    // Assert
    builder.thenDatabaseErrorWasPropagated(error);
  });
});
