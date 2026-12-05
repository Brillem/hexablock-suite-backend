import { describe, it } from 'vitest';
import { LevelDomainBuilder } from '../../support/builders/LevelDomainBuilder.js';

describe('SortLevelValidator', () => {
  it('should_accept_a_valid_sort_level_when_board_uses_radius_2_and_initial_stacks_fit', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenValidSortLevel();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationSucceeds();
  });

  it('should_accept_each_frontend_color_token_when_the_palette_contains_all_supported_colors', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithAllSupportedColors();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationSucceeds();
  });

  it('should_reject_a_custom_board_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithCustomBoard();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('board');
  });

  it('should_reject_a_radius_other_than_2_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithWrongRadius();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('board');
  });

  it('should_reject_a_non_positive_goals_target_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithInvalidGoalsTarget();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.goalsTarget');
  });

  it('should_reject_a_non_integer_seed_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithInvalidSeed();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.seed');
  });

  it('should_reject_fewer_than_two_colors_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithTooFewColors();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.colors');
  });

  it('should_reject_duplicate_colors_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithDuplicateColors();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.colors.1');
  });

  it('should_reject_uppercase_color_tokens_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithUnsupportedColor('RED');

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.colors.0');
  });

  it('should_reject_hex_color_tokens_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithUnsupportedColor('#ff0000');

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.colors.0');
  });

  it('should_reject_other_color_names_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithUnsupportedColor('cyan');

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.colors.0');
  });

  it('should_reject_a_stack_outside_the_radius_board_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithStackOutsideBoard();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.initialStacks.0.cell');
  });

  it('should_reject_duplicate_initial_stack_cells_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithDuplicateStackCells();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.initialStacks.1.cell');
  });

  it('should_reject_stack_colors_outside_the_level_palette_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithColorOutsidePalette();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.initialStacks.0.colors.0');
  });

  it('should_reject_an_uppercase_stack_color_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithUnsupportedStackColor('RED');

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.initialStacks.0.colors.0');
  });

  it('should_reject_a_hex_stack_color_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithUnsupportedStackColor('#ff0000');

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.initialStacks.0.colors.0');
  });

  it('should_reject_an_unknown_stack_color_when_validating_a_sort_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithUnsupportedStackColor('cyan');

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.initialStacks.0.colors.0');
  });

  it('should_reject_ten_identical_tiles_when_validating_an_initial_stack', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithTenIdenticalTiles();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.initialStacks.0.colors');
  });

  it('should_reject_more_than_ten_tiles_when_validating_an_initial_stack', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenSortLevelWithTooManyTiles();

    // Act
    await builder.whenSortValidationRuns();

    // Assert
    builder.thenValidationFailsFor('sort.initialStacks.0.colors');
  });
});
