import { describe, it } from 'vitest';
import { LevelDomainBuilder } from '../../support/builders/LevelDomainBuilder.js';

describe('FitLevelValidator', () => {
  it('should_accept_a_valid_fit_level_when_board_area_and_thresholds_match', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenValidFitLevel();

    // Act
    await builder.whenFitValidationRuns();

    // Assert
    builder.thenValidationSucceeds();
  });

  it('should_reject_a_radius_board_when_validating_a_fit_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenFitLevelWithRadiusBoard();

    // Act
    await builder.whenFitValidationRuns();

    // Assert
    builder.thenValidationFailsFor('board.shape');
  });

  it('should_reject_duplicate_piece_ids_when_validating_a_fit_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenFitLevelWithDuplicatePieceIds();

    // Act
    await builder.whenFitValidationRuns();

    // Assert
    builder.thenValidationFailsFor('fit.pieces.1.id');
  });

  it('should_reject_piece_area_mismatch_when_validating_a_fit_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenFitLevelWithWrongPieceArea();

    // Act
    await builder.whenFitValidationRuns();

    // Assert
    builder.thenValidationFailsFor('fit.pieces');
  });

  it('should_reject_non_increasing_move_thresholds_when_validating_a_fit_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenFitLevelWithInvalidMoveThresholds();

    // Act
    await builder.whenFitValidationRuns();

    // Assert
    builder.thenValidationFailsFor('fit.scoring.maxMoves');
  });

  it('should_reject_non_increasing_time_thresholds_when_validating_a_fit_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenFitLevelWithInvalidTimeThresholds();

    // Act
    await builder.whenFitValidationRuns();

    // Assert
    builder.thenValidationFailsFor('fit.scoring.maxTimeSeconds');
  });

  it('should_reject_non_positive_thresholds_when_validating_a_fit_level', async () => {
    // Arrange
    const builder = new LevelDomainBuilder().givenFitLevelWithNonPositiveThresholds();

    // Act
    await builder.whenFitValidationRuns();

    // Assert
    builder.thenValidationFailsFor('fit.scoring.maxMoves');
  });
});
