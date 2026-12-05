import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';
import { PostgresIntegrationBuilder } from '../support/builders/PostgresIntegrationBuilder.js';

describe('Level endpoints with PostgreSQL 16', () => {
  let builder: PostgresIntegrationBuilder | undefined;

  function getBuilder(): PostgresIntegrationBuilder {
    if (!builder) {
      throw new Error('Levels integration setup did not initialize its builder.');
    }
    return builder;
  }

  beforeAll(async () => {
    builder = await PostgresIntegrationBuilder.create();
  });

  afterEach(async () => {
    await getBuilder().cleanupLevels();
  });

  afterAll(async () => {
    await builder?.close();
  });

  it('should_return_401_when_put_is_requested_without_a_token', async () => {
    // Arrange
    const levels = getBuilder().givenFitLevelPayload();

    // Act
    await levels.whenPuttingPreparedLevel();

    // Assert
    levels.thenLevelErrorMatches(401, 'UNAUTHORIZED');
  });

  it('should_return_403_when_a_player_puts_a_level', async () => {
    // Arrange
    const levels = getBuilder().givenFitLevelPayload();

    // Act
    await levels.whenPuttingPreparedLevel('player');

    // Assert
    levels.thenLevelErrorMatches(403, 'FORBIDDEN');
  });

  it('should_create_a_fit_level_when_an_admin_puts_a_valid_definition', async () => {
    // Arrange
    const levels = getBuilder().givenFitLevelPayload();

    // Act
    await levels.whenPuttingPreparedLevel('admin');

    // Assert
    levels
      .thenLevelResponseStatusIs(201)
      .thenPreparedLevelResponseMatchesPayload()
      .thenPreparedLevelResponseIncludesConfig();
  });

  it('should_create_a_sort_level_when_an_admin_puts_a_valid_definition', async () => {
    // Arrange
    const levels = getBuilder().givenSortLevelPayload();

    // Act
    await levels.whenPuttingPreparedLevel('admin');

    // Assert
    levels
      .thenLevelResponseStatusIs(201)
      .thenPreparedLevelResponseMatchesPayload()
      .thenPreparedLevelResponseIncludesConfig();
  });

  it('should_return_200_when_an_admin_replaces_an_existing_level', async () => {
    // Arrange
    const levels = getBuilder();
    await levels.givenFitLevelForReplacement();

    // Act
    await levels.whenPuttingPreparedLevel('admin');

    // Assert
    levels
      .thenLevelResponseStatusIs(200)
      .thenPreparedLevelResponseMatchesPayload();
  });

  it('should_return_validation_details_when_fit_thresholds_are_not_increasing', async () => {
    // Arrange
    const levels = getBuilder().givenFitLevelPayloadWithInvalidThresholds();

    // Act
    await levels.whenPuttingPreparedLevel('admin');

    // Assert
    levels.thenLevelValidationDetailsAre([
      { field: 'fit.scoring.maxMoves', message: 'Must contain 3 increasing values.' },
    ]);
  });

  it('should_return_validation_details_when_schema_version_is_not_supported', async () => {
    // Arrange
    const levels = getBuilder().givenFitLevelPayloadWithInvalidSchemaVersion();

    // Act
    await levels.whenPuttingPreparedLevel('admin');

    // Assert
    levels.thenLevelValidationDetailsAre([
      { field: 'schemaVersion', message: 'Must be 1.' },
    ]);
  });

  it('should_reject_a_color_outside_the_frontend_catalog_when_putting_sort', async () => {
    // Arrange
    const levels = getBuilder().givenSortLevelPayloadWithInvalidColor('RED');

    // Act
    await levels.whenPuttingPreparedLevel('admin');

    // Assert
    levels.thenLevelValidationDetailsAre([
      {
        field: 'sort.colors.0',
        message: 'Must be one of red, blue, green, yellow, purple, or orange.',
      },
    ]);
  });

  it('should_return_validation_details_when_path_and_body_level_ids_do_not_match', async () => {
    // Arrange
    const levels = getBuilder().givenFitLevelPayload();
    levels.givenMismatchedPathLevelId();

    // Act
    await levels.whenPuttingPreparedLevel('admin');

    // Assert
    levels.thenLevelValidationDetailsAre([
      { field: 'levelId', message: 'Must match the levelId in the path.' },
    ]);
  });

  it('should_return_validation_details_when_path_and_body_game_ids_do_not_match', async () => {
    // Arrange
    const levels = getBuilder().givenFitLevelPayload();
    levels.givenMismatchedPathGameId();

    // Act
    await levels.whenPuttingPreparedLevel('admin');

    // Assert
    levels.thenLevelValidationDetailsAre([
      { field: 'gameId', message: 'Must match the gameId in the path.' },
    ]);
  });

  it('should_return_validation_details_when_updated_since_is_not_a_date_time', async () => {
    // Arrange
    const levels = getBuilder();

    // Act
    await levels.whenListingLevels('fit', 'yesterday');

    // Assert
    levels.thenLevelValidationDetailsAre([
      { field: 'updatedSince', message: 'Must be a valid date-time.' },
    ]);
  });

  it('should_list_levels_in_order_and_filter_after_updated_since', async () => {
    // Arrange
    const levels = getBuilder();
    await levels.givenLevelsForOrderedList();

    // Act
    await levels.whenListingPreparedFitLevels();

    // Assert
    levels.thenLevelResponseStatusIs(200).thenPreparedLevelsAreOrdered();

    // Act
    await levels.whenListingAfterLastPreparedWrite();

    // Assert
    levels.thenLevelResponseStatusIs(200).thenLevelListIsEmpty();
  });

  it('should_return_a_stored_level_when_it_exists', async () => {
    // Arrange
    const levels = getBuilder().givenFitLevelPayload();
    await levels.givenLevelIsCreated();

    // Act
    await levels.whenGettingPreparedLevel();

    // Assert
    levels
      .thenLevelResponseStatusIs(200)
      .thenPreparedLevelResponseMatchesPayload()
      .thenPreparedLevelResponseIncludesConfig();
  });

  it('should_return_level_not_found_when_a_level_does_not_exist', async () => {
    // Arrange
    const levels = getBuilder();

    // Act
    await levels.whenGettingMissingLevel();

    // Assert
    levels.thenLevelErrorMatches(404, 'LEVEL_NOT_FOUND');
  });

  it('should_return_validation_error_when_get_uses_an_invalid_level_id', async () => {
    // Arrange
    const levels = getBuilder();

    // Act
    await levels.whenGettingInvalidLevelId();

    // Assert
    levels.thenLevelValidationDetailsAre([
      { field: 'levelId', message: 'Must be a positive integer.' },
    ]);
  });

  it('should_return_validation_error_when_get_uses_an_invalid_game_id', async () => {
    // Arrange
    const levels = getBuilder();

    // Act
    await levels.whenGettingInvalidGameId();

    // Assert
    levels.thenLevelValidationDetailsAre([
      { field: 'gameId', message: 'Must be fit or sort.' },
    ]);
  });
});
