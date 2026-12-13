import { describe, it } from 'vitest';
import { ProgressDomainBuilder } from '../../support/builders/ProgressDomainBuilder.js';

describe('Progress records', () => {
  it('should_update_score_and_achieved_at_when_a_higher_score_is_merged', () => {
    // Arrange
    const achievedAt = new Date('2026-02-01T00:00:00.000Z');
    const progress = new ProgressDomainBuilder();

    // Act
    progress.whenMergingScore(100, achievedAt);

    // Assert
    progress.thenScoreIs(100, achievedAt);
  });

  it('should_keep_score_and_timestamp_when_a_tied_score_is_merged', () => {
    // Arrange
    const progress = new ProgressDomainBuilder();

    // Act
    progress.whenMergingScore(80, new Date('2026-02-01T00:00:00.000Z'));

    // Assert
    progress.thenScoreIsOriginal();
  });

  it('should_keep_score_and_timestamp_when_score_regresses', () => {
    // Arrange
    const progress = new ProgressDomainBuilder();

    // Act
    progress.whenMergingScore(20, new Date('2026-02-01T00:00:00.000Z'));

    // Assert
    progress.thenScoreIsOriginal();
  });

  it('should_keep_the_highest_best_tile_when_merge_entries_carry_tiles', () => {
    // Arrange
    const progress = new ProgressDomainBuilder();

    // Act
    progress.whenMergingTiles(
      [{ points: 10, bestTile: 256 }, { points: 20, bestTile: 64 }],
      new Date('2026-02-01T00:00:00.000Z'),
    );

    // Assert
    progress.thenBestTileIs(256).thenScoreIsOriginal();
  });

  it('should_keep_the_best_tile_when_a_lower_tile_comes_with_a_higher_score', () => {
    // Arrange
    const achievedAt = new Date('2026-02-01T00:00:00.000Z');
    const progress = new ProgressDomainBuilder();

    // Act
    progress.whenMergingTiles([{ points: 500, bestTile: 32 }], achievedAt);

    // Assert
    progress.thenBestTileIs(128).thenScoreIs(500, achievedAt);
  });

  it('should_have_no_best_tile_when_a_lines_score_is_merged', () => {
    // Arrange
    const progress = new ProgressDomainBuilder();

    // Act
    progress.whenMergingScore(100, new Date('2026-02-01T00:00:00.000Z'));

    // Assert
    progress.thenBestTileIs(null);
  });

  it('should_update_fit_stars_and_timestamp_when_stars_improve', () => {
    // Arrange
    const achievedAt = new Date('2026-02-01T00:00:00.000Z');
    const progress = new ProgressDomainBuilder();

    // Act
    progress.whenMergingStars(3, achievedAt);

    // Assert
    progress.thenStarsAre(3, achievedAt);
  });

  it('should_keep_fit_timestamp_when_stars_tie', () => {
    // Arrange
    const progress = new ProgressDomainBuilder();

    // Act
    progress.whenMergingStars(2, new Date('2026-02-01T00:00:00.000Z'));

    // Assert
    progress.thenFitIsOriginal();
  });

  it('should_keep_fit_timestamp_when_stars_regress', () => {
    // Arrange
    const progress = new ProgressDomainBuilder();

    // Act
    progress.whenMergingStars(1, new Date('2026-02-01T00:00:00.000Z'));

    // Assert
    progress.thenFitIsOriginal();
  });

  it('should_update_sort_moves_and_timestamp_when_moves_improve', () => {
    // Arrange
    const achievedAt = new Date('2026-02-01T00:00:00.000Z');
    const progress = new ProgressDomainBuilder();

    // Act
    progress.whenMergingMoves(8, achievedAt);

    // Assert
    progress.thenMovesAre(8, achievedAt);
  });

  it('should_keep_sort_timestamp_when_moves_tie', () => {
    // Arrange
    const progress = new ProgressDomainBuilder();

    // Act
    progress.whenMergingMoves(10, new Date('2026-02-01T00:00:00.000Z'));

    // Assert
    progress.thenSortIsOriginal();
  });

  it('should_keep_sort_timestamp_when_moves_regress', () => {
    // Arrange
    const progress = new ProgressDomainBuilder();

    // Act
    progress.whenMergingMoves(12, new Date('2026-02-01T00:00:00.000Z'));

    // Assert
    progress.thenSortIsOriginal();
  });
});
