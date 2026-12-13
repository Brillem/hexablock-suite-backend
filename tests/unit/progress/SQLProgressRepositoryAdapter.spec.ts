import { describe, it } from 'vitest';
import { SQLProgressRepositoryAdapterBuilder } from '../../support/builders/SQLProgressRepositoryAdapterBuilder.js';
import { ProgressMother } from '../../support/mothers/ProgressMother.js';

describe('SQLProgressRepositoryAdapter', () => {
  it('should_return_no_record_when_no_score_exists', async () => {
    // Arrange
    const repository = new SQLProgressRepositoryAdapterBuilder().givenQueryResponses([]);

    // Act
    await repository.whenFindingByGame('user-1', 'lines');

    // Assert
    repository.thenRecordMatches(null);
  });

  it('should_read_level_progress_in_ascending_order_when_a_fit_record_exists', async () => {
    // Arrange
    const repository = new SQLProgressRepositoryAdapterBuilder().givenQueryResponses([
      { game_id: 'fit', level_id: 1, stars: 3, best_moves: null, achieved_at: '2026-01-01T00:00:00Z' },
      { game_id: 'fit', level_id: 3, stars: 2, best_moves: null, achieved_at: '2026-01-03T00:00:00Z' },
    ]);

    // Act
    await repository.whenFindingByGame('user-1', 'fit');

    // Assert
    repository
      .thenQueryIncludes('ORDER BY level_id ASC')
      .thenRecordMatches(ProgressMother.fit([
          { levelId: 1, stars: 3, achievedAt: new Date('2026-01-01T00:00:00Z') },
          { levelId: 3, stars: 2, achievedAt: new Date('2026-01-03T00:00:00Z') },
        ], 'user-1'));
  });

  it('should_assemble_one_level_record_per_game_when_reading_all_progress', async () => {
    // Arrange
    const repository = new SQLProgressRepositoryAdapterBuilder().givenQueryResponses(
      [
        { game_id: 'lines', best_score: 140, achieved_at: '2026-01-01T00:00:00Z' },
        { game_id: 'merge', best_score: 210, achieved_at: '2026-01-02T00:00:00Z' },
      ],
      [
        { game_id: 'fit', level_id: 1, stars: 2, best_moves: null, achieved_at: '2026-01-03T00:00:00Z' },
        { game_id: 'fit', level_id: 2, stars: 3, best_moves: null, achieved_at: '2026-01-04T00:00:00Z' },
        { game_id: 'sort', level_id: 1, stars: null, best_moves: 8, achieved_at: '2026-01-05T00:00:00Z' },
      ],
    );

    // Act
    await repository.whenFindingAll('user-1');

    // Assert
    repository.thenRecordMatches([
      ProgressMother.fit([
        { levelId: 1, stars: 2, achievedAt: new Date('2026-01-03T00:00:00Z') },
        { levelId: 2, stars: 3, achievedAt: new Date('2026-01-04T00:00:00Z') },
      ]),
      ProgressMother.score('lines', 140, new Date('2026-01-01T00:00:00Z'), 'user-1'),
      ProgressMother.score('merge', 210, new Date('2026-01-02T00:00:00Z'), 'user-1'),
      ProgressMother.sort([
        { levelId: 1, bestMoves: 8, achievedAt: new Date('2026-01-05T00:00:00Z') },
      ]),
    ]);
  });

  it('should_keep_existing_achieved_at_when_a_score_ties_or_regresses', async () => {
    // Arrange
    const repository = new SQLProgressRepositoryAdapterBuilder().givenQueryResponses([]);

    // Act
    await repository.whenSaving(
      ProgressMother.score('lines', 90, new Date('2026-04-05T06:07:08.000Z'), 'user-1'),
    );

    // Assert
    repository
      .thenQueryIncludes('WHEN EXCLUDED.best_score > score_progress.best_score')
      .thenQueryIncludes('ELSE score_progress.achieved_at');
  });

  it('should_keep_existing_achieved_at_when_fit_stars_tie_or_regress', async () => {
    // Arrange
    const repository = new SQLProgressRepositoryAdapterBuilder().givenQueryResponses([]);

    // Act
    await repository.whenSaving(ProgressMother.fit([
      { levelId: 1, stars: 3, achievedAt: new Date('2026-04-05T06:07:08.000Z') },
    ]));

    // Assert
    repository
      .thenQueryIncludes('WHEN EXCLUDED.stars > level_progress.stars')
      .thenQueryIncludes('ELSE level_progress.achieved_at');
  });

  it('should_keep_existing_achieved_at_when_sort_moves_tie_or_regress', async () => {
    // Arrange
    const repository = new SQLProgressRepositoryAdapterBuilder().givenQueryResponses([]);

    // Act
    await repository.whenSaving(ProgressMother.sort([
      { levelId: 1, bestMoves: 10, achievedAt: new Date('2026-04-05T06:07:08.000Z') },
    ]));

    // Assert
    repository
      .thenQueryIncludes('WHEN EXCLUDED.best_moves < level_progress.best_moves')
      .thenQueryIncludes('ELSE level_progress.achieved_at');
  });

  it('should_not_insert_score_progress_when_a_score_record_is_empty', async () => {
    // Arrange
    const repository = new SQLProgressRepositoryAdapterBuilder().givenQueryResponses([]);

    // Act
    await repository.whenSaving(ProgressMother.score('lines', null, null, 'user-1'));

    // Assert
    repository.thenNoScoreInsertOccurred();
  });

  it('should_read_the_best_tile_when_a_merge_record_has_one', async () => {
    // Arrange
    const repository = new SQLProgressRepositoryAdapterBuilder().givenQueryResponses([
      { game_id: 'merge', best_score: 210, best_tile: 256, achieved_at: '2026-01-02T00:00:00Z' },
    ]);

    // Act
    await repository.whenFindingByGame('user-1', 'merge');

    // Assert
    repository.thenRecordMatches(
      ProgressMother.score('merge', 210, new Date('2026-01-02T00:00:00Z'), 'user-1', 256),
    );
  });

  it('should_read_no_best_tile_when_a_stored_record_predates_best_tiles', async () => {
    // Arrange
    const repository = new SQLProgressRepositoryAdapterBuilder().givenQueryResponses([
      { game_id: 'merge', best_score: 210, best_tile: null, achieved_at: '2026-01-02T00:00:00Z' },
    ]);

    // Act
    await repository.whenFindingByGame('user-1', 'merge');

    // Assert
    repository.thenRecordMatches(
      ProgressMother.score('merge', 210, new Date('2026-01-02T00:00:00Z'), 'user-1'),
    );
  });

  it('should_keep_the_higher_stored_best_tile_when_a_merge_record_is_saved', async () => {
    // Arrange
    const repository = new SQLProgressRepositoryAdapterBuilder().givenQueryResponses([]);

    // Act
    await repository.whenSaving(
      ProgressMother.score('merge', 90, new Date('2026-04-05T06:07:08.000Z'), 'user-1', 128),
    );

    // Assert
    repository
      .thenQueryIncludes('best_tile')
      .thenQueryIncludes('GREATEST(score_progress.best_tile, EXCLUDED.best_tile)');
  });
});
