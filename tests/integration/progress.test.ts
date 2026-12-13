import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';
import { ProgressIntegrationBuilder } from '../support/builders/ProgressIntegrationBuilder.js';

describe('Progress endpoints with PostgreSQL 16', () => {
  let builder: ProgressIntegrationBuilder | undefined;

  function getBuilder(): ProgressIntegrationBuilder {
    if (!builder) {
      throw new Error('Progress integration setup did not initialize its builder.');
    }
    return builder;
  }

  beforeAll(async () => {
    builder = await ProgressIntegrationBuilder.create();
  });

  afterEach(async () => {
    await getBuilder().cleanup();
  });

  afterAll(async () => {
    await builder?.close();
  });

  it('should_return_401_when_any_progress_endpoint_has_no_token', async () => {
    // Arrange
    const progress = getBuilder();

    // Act
    await progress.whenGettingAll();

    // Assert
    progress.thenErrorIs(401, 'UNAUTHORIZED');

    // Act
    await progress.whenGettingGame('lines');

    // Assert
    progress.thenErrorIs(401, 'UNAUTHORIZED');

    // Act
    await progress.whenSyncing('lines', [{ type: 'score', points: 10 }]);

    // Assert
    progress.thenErrorIs(401, 'UNAUTHORIZED');
  });

  it('should_keep_the_best_score_when_a_worse_lines_score_is_synced', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');

    // Act
    await progress.whenSyncing('lines', [{ type: 'score', points: 100 }], 'first');

    // Assert
    progress.thenLatestProgressIs({ gameId: 'lines', bestScore: 100 });

    // Act
    await progress.whenSyncing('lines', [{ type: 'score', points: 50 }], 'first');

    // Assert
    progress
      .thenLatestProgressIs({ gameId: 'lines', bestScore: 100 })
      .thenLatestAchievedAtMatchesPrevious();
  });

  it('should_keep_the_best_score_when_a_worse_merge_score_is_synced', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');

    // Act
    await progress.whenSyncing('merge', [{ type: 'score', points: 200 }], 'first');

    // Assert
    progress.thenLatestProgressIs({ gameId: 'merge', bestScore: 200 });

    // Act
    await progress.whenSyncing('merge', [{ type: 'score', points: 100 }], 'first');

    // Assert
    progress
      .thenLatestProgressIs({ gameId: 'merge', bestScore: 200 })
      .thenLatestAchievedAtMatchesPrevious();
  });

  it('should_keep_the_highest_best_tile_when_merge_entries_carry_tiles', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');

    // Act
    await progress.whenSyncing('merge', [{ type: 'score', points: 200, bestTile: 256 }], 'first');

    // Assert
    progress.thenLatestProgressIs({ gameId: 'merge', bestScore: 200, bestTile: 256 });

    // Act
    await progress.whenSyncing('merge', [{ type: 'score', points: 300, bestTile: 64 }], 'first');
    await progress.whenGettingGame('merge', 'first');

    // Assert
    progress.thenLatestProgressIs({ gameId: 'merge', bestScore: 300, bestTile: 256 });
  });

  it('should_return_no_best_tile_when_a_merge_score_has_none', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');

    // Act
    await progress.whenSyncing('merge', [{ type: 'score', points: 200 }], 'first');

    // Assert
    progress.thenLatestProgressIs({ gameId: 'merge', bestScore: 200, bestTile: null });
  });

  it('should_return_422_when_a_lines_score_carries_a_best_tile', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');

    // Act
    await progress.whenSyncing('lines', [{ type: 'score', points: 10, bestTile: 256 }], 'first');

    // Assert
    progress.thenErrorIs(
      422,
      'ENTRY_TYPE_MISMATCH',
      "Field 'bestTile' is not valid for game 'lines'.",
    );
  });

  it('should_return_400_when_a_best_tile_is_invalid', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');

    // Act
    await progress.whenSyncing('merge', [{ type: 'score', points: 10, bestTile: 1 }], 'first');

    // Assert
    progress.thenErrorIs(400, 'VALIDATION_ERROR');
  });

  it('should_keep_the_best_rating_when_a_worse_fit_rating_is_synced', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');
    await progress.givenLevels({ gameId: 'fit', levelId: 7 });

    // Act
    await progress.whenSyncing('fit', [{ type: 'levelRated', levelId: 7, stars: 3 }], 'first');

    // Assert
    progress.thenLatestProgressIs({ gameId: 'fit', levels: [{ levelId: 7, stars: 3 }] });

    // Act
    await progress.whenSyncing('fit', [{ type: 'levelRated', levelId: 7, stars: 1 }], 'first');

    // Assert
    progress
      .thenLatestProgressIs({ gameId: 'fit', levels: [{ levelId: 7, stars: 3 }] })
      .thenLatestAchievedAtMatchesPrevious();
  });

  it('should_keep_the_best_moves_when_a_worse_sort_result_is_synced', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');
    await progress.givenLevels({ gameId: 'sort', levelId: 8 });

    // Act
    await progress.whenSyncing('sort', [{ type: 'levelCompleted', levelId: 8, moves: 5 }], 'first');

    // Assert
    progress.thenLatestProgressIs({ gameId: 'sort', levels: [{ levelId: 8, bestMoves: 5 }] });

    // Act
    await progress.whenSyncing('sort', [{ type: 'levelCompleted', levelId: 8, moves: 10 }], 'first');

    // Assert
    progress
      .thenLatestProgressIs({ gameId: 'sort', levels: [{ levelId: 8, bestMoves: 5 }] })
      .thenLatestAchievedAtMatchesPrevious();
  });

  it('should_return_422_when_entry_type_does_not_match_the_game', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');

    // Act
    await progress.whenSyncing('fit', [{ type: 'score', points: 10 }], 'first');

    // Assert
    progress.thenErrorIs(
      422,
      'ENTRY_TYPE_MISMATCH',
      "Entry type 'score' is not valid for game 'fit'.",
    );
  });

  it('should_return_404_when_a_level_does_not_exist', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');

    // Act
    await progress.whenSyncing('fit', [{ type: 'levelRated', levelId: 999, stars: 3 }], 'first');

    // Assert
    progress.thenErrorIs(404, 'LEVEL_NOT_FOUND', "Level 'fit-999' does not exist.");
  });

  it('should_return_400_when_entries_are_empty_or_exceed_the_limit', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');

    // Act
    await progress.whenSyncing('lines', [], 'first');

    // Assert
    progress.thenErrorIs(400, 'VALIDATION_ERROR');

    // Act
    await progress.whenSyncing('lines', Array.from({ length: 101 }, () => ({ type: 'score', points: 1 })), 'first');

    // Assert
    progress.thenErrorIs(400, 'VALIDATION_ERROR');
  });

  it('should_return_400_when_score_points_are_invalid', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');

    // Act
    await progress.whenSyncing('lines', [{ type: 'score', points: -1 }], 'first');

    // Assert
    progress.thenErrorIs(400, 'VALIDATION_ERROR');
  });

  it('should_return_400_when_fit_stars_are_invalid', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');
    await progress.givenLevels({ gameId: 'fit', levelId: 9 });

    // Act
    await progress.whenSyncing('fit', [{ type: 'levelRated', levelId: 9, stars: 4 }], 'first');

    // Assert
    progress.thenErrorIs(400, 'VALIDATION_ERROR');
  });

  it('should_return_400_when_sort_moves_are_invalid', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');
    await progress.givenLevels({ gameId: 'sort', levelId: 10 });

    // Act
    await progress.whenSyncing('sort', [{ type: 'levelCompleted', levelId: 10, moves: 0 }], 'first');

    // Assert
    progress.thenErrorIs(400, 'VALIDATION_ERROR');
  });

  it('should_return_400_when_get_uses_an_invalid_game_id', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');

    // Act
    await progress.whenGettingGame('invalid', 'first');

    // Assert
    progress.thenErrorIs(400, 'VALIDATION_ERROR');
  });

  it('should_return_an_empty_record_when_a_game_has_no_progress', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');

    // Act
    await progress.whenGettingGame('lines', 'first');

    // Assert
    progress.thenBodyMatches({ gameId: 'lines', bestScore: null, achievedAt: null });
  });

  it('should_return_one_game_and_all_records_when_progress_exists', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');
    await progress.whenSyncing('lines', [{ type: 'score', points: 70 }], 'first');
    await progress.whenSyncing('merge', [{ type: 'score', points: 90 }], 'first');

    // Act
    await progress.whenGettingGame('merge', 'first');

    // Assert
    progress.thenLatestProgressIs({ gameId: 'merge', bestScore: 90 });

    // Act
    await progress.whenGettingAll('first');

    // Assert
    progress.thenStatusIs(200).thenLatestProgressIs([
      { gameId: 'lines', bestScore: 70 },
      { gameId: 'merge', bestScore: 90 },
    ]);
  });

  it('should_isolate_progress_when_two_users_sync_separately', async () => {
    // Arrange
    const progress = getBuilder();
    await progress.givenUser('first');
    await progress.givenUser('second');
    await progress.whenSyncing('lines', [{ type: 'score', points: 70 }], 'first');

    // Act
    await progress.whenGettingGame('lines', 'second');

    // Assert
    progress.thenBodyMatches({ gameId: 'lines', bestScore: null, achievedAt: null });

    // Act
    await progress.whenGettingAll('second');

    // Assert
    progress.thenBodyMatches([]);
  });
});
