import { describe, it } from 'vitest';
import { LevelDomainBuilder } from '../../support/builders/LevelDomainBuilder.js';

describe('Level board shapes', () => {
  it('should_generate_19_cells_around_a_non_origin_center_when_radius_is_2', async () => {
    // Arrange
    const builder = new LevelDomainBuilder();

    // Act
    await builder.whenRadiusCellsAreGenerated({ q: 4, r: -3 }, 2);

    // Assert
    builder.thenRadiusHasCellCount(19).thenRadiusContains({ q: 4, r: -3 });
  });

  it('should_include_only_axial_cells_within_the_requested_distance_when_radius_is_generated', async () => {
    // Arrange
    const builder = new LevelDomainBuilder();

    // Act
    await builder.whenRadiusCellsAreGenerated({ q: 4, r: -3 }, 1);

    // Assert
    builder.thenCellsAre([
      { q: 3, r: -3 },
      { q: 3, r: -2 },
      { q: 4, r: -4 },
      { q: 4, r: -3 },
      { q: 4, r: -2 },
      { q: 5, r: -4 },
      { q: 5, r: -3 },
    ]);
  });

  it('should_reject_duplicate_cells_when_custom_board_is_constructed', async () => {
    // Arrange
    const builder = new LevelDomainBuilder();

    // Act
    await builder.whenCustomBoardIsConstructed([
      { q: 0, r: 0 },
      { q: 0, r: 0 },
    ]);

    // Assert
    builder.thenValidationFailsFor('board.cells.1');
  });

  it('should_reject_an_empty_cell_list_when_custom_board_is_constructed', async () => {
    // Arrange
    const builder = new LevelDomainBuilder();

    // Act
    await builder.whenCustomBoardIsConstructed([]);

    // Assert
    builder.thenValidationFailsFor('board.cells');
  });

  it('should_reject_a_non_positive_radius_when_a_radius_board_is_constructed', async () => {
    // Arrange
    const builder = new LevelDomainBuilder();

    // Act
    await builder.whenRadiusBoardIsConstructed({ q: 0, r: 0 }, 0);

    // Assert
    builder.thenValidationFailsFor('board.radius');
  });

  it('should_preserve_unique_custom_cells_when_board_is_constructed', async () => {
    // Arrange
    const cells = [{ q: -1, r: 2 }, { q: 3, r: 1 }];
    const builder = new LevelDomainBuilder();

    // Act
    await builder.whenCustomBoardIsConstructed(cells);

    // Assert
    builder.thenCellsAre(cells);
  });
});
