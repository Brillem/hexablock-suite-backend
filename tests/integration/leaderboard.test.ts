import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';
import { LeaderboardIntegrationBuilder } from '../support/builders/LeaderboardIntegrationBuilder.js';

describe('leaderboard endpoint with PostgreSQL 16', () => {
  let builder: LeaderboardIntegrationBuilder | undefined;

  function getBuilder(): LeaderboardIntegrationBuilder {
    if (!builder) throw new Error('Leaderboard integration setup did not initialize its builder.');
    return builder;
  }

  beforeAll(async () => {
    builder = await LeaderboardIntegrationBuilder.create();
  });

  afterEach(async () => {
    await builder?.cleanup();
  });

  afterAll(async () => {
    await builder?.close();
  });

  it('should_return_401_when_token_is_missing', async () => {
    // Arrange
    const leaderboard = getBuilder();

    // Act
    await leaderboard.whenGetting('lines');

    // Assert
    leaderboard.thenErrorIs(401, 'UNAUTHORIZED');
  });

  it('should_return_400_when_game_id_or_integer_query_values_are_invalid', async () => {
    // Arrange
    const leaderboard = getBuilder();
    await leaderboard.givenUser('player');

    // Act
    await leaderboard.whenGetting('unknown', {}, 'player');

    // Assert
    leaderboard.thenErrorIs(400, 'VALIDATION_ERROR');

    // Act
    await leaderboard.whenGetting('fit', { levelId: '1x' }, 'player');

    // Assert
    leaderboard.thenErrorIs(400, 'VALIDATION_ERROR');

    // Act
    await leaderboard.whenGetting('fit', {}, 'player');

    // Assert
    leaderboard.thenErrorIs(400, 'VALIDATION_ERROR');

    // Act
    await leaderboard.whenGetting('lines', { limit: '101' }, 'player');

    // Assert
    leaderboard.thenErrorIs(400, 'VALIDATION_ERROR');
  });

  it('should_return_400_when_level_id_is_forbidden_for_score_games', async () => {
    // Arrange
    const leaderboard = getBuilder();
    await leaderboard.givenUser('player');

    // Act
    await leaderboard.whenGetting('lines', { levelId: 1 }, 'player');

    // Assert
    leaderboard.thenErrorIs(400, 'VALIDATION_ERROR');

    // Act
    await leaderboard.whenGetting('merge', { levelId: 1 }, 'player');

    // Assert
    leaderboard.thenErrorIs(400, 'VALIDATION_ERROR');
  });

  it('should_return_404_when_level_does_not_exist', async () => {
    // Arrange
    const leaderboard = getBuilder();
    await leaderboard.givenUser('player');

    // Act
    await leaderboard.whenGetting('fit', { levelId: 999999 }, 'player');

    // Assert
    leaderboard.thenErrorIs(404, 'LEVEL_NOT_FOUND', "Level 'fit-999999' does not exist.");
  });

  it('should_order_lines_and_merge_by_score_then_achievement_time', async () => {
    // Arrange
    const leaderboard = getBuilder();
    await leaderboard.givenUser('later', 'later-player')
      .then((current) => current.givenUser('earlier', 'earlier-player'))
      .then((current) => current.givenUser('lower', 'lower-player'))
      .then((current) => current.givenUser('username-tie', 'aardvark-player'));
    await leaderboard.givenScore('later', 'lines', 100, '2026-02-01T00:00:00.000Z');
    await leaderboard.givenScore('earlier', 'lines', 100, '2026-01-01T00:00:00.000Z');
    await leaderboard.givenScore('lower', 'lines', 50, '2025-01-01T00:00:00.000Z');
    await leaderboard.givenScore('username-tie', 'lines', 100, '2026-02-01T00:00:00.000Z');
    await leaderboard.givenScore('later', 'merge', 100, '2026-02-01T00:00:00.000Z');
    await leaderboard.givenScore('earlier', 'merge', 100, '2026-01-01T00:00:00.000Z');
    await leaderboard.givenScore('username-tie', 'merge', 100, '2026-02-01T00:00:00.000Z');

    // Act
    await leaderboard.whenGetting('lines', {}, 'later');

    // Assert
    leaderboard.thenUsernamesAre('earlier-player', 'aardvark-player', 'later-player', 'lower-player')
      .thenItemsContainOnlyMetric('bestScore');

    // Act
    await leaderboard.whenGetting('merge', {}, 'later');

    // Assert
    leaderboard.thenUsernamesAre('earlier-player', 'aardvark-player', 'later-player')
      .thenItemsContainOnlyMetric('bestScore');
  });

  it('should_order_fit_and_sort_by_their_metrics_then_achievement_time', async () => {
    // Arrange
    const leaderboard = getBuilder();
    await leaderboard.givenUser('later', 'later-level-player')
      .then((current) => current.givenUser('earlier', 'earlier-level-player'))
      .then((current) => current.givenUser('lower', 'lower-level-player'));
    await leaderboard.givenLevel('fit', 90001);
    await leaderboard.givenLevel('sort', 90002);
    await leaderboard.givenLevelResult('later', 'fit', 90001, 3, '2026-02-01T00:00:00.000Z');
    await leaderboard.givenLevelResult('earlier', 'fit', 90001, 3, '2026-01-01T00:00:00.000Z');
    await leaderboard.givenLevelResult('lower', 'fit', 90001, 2, '2025-01-01T00:00:00.000Z');
    await leaderboard.givenLevelResult('later', 'sort', 90002, 5, '2026-02-01T00:00:00.000Z');
    await leaderboard.givenLevelResult('earlier', 'sort', 90002, 5, '2026-01-01T00:00:00.000Z');
    await leaderboard.givenLevelResult('lower', 'sort', 90002, 8, '2025-01-01T00:00:00.000Z');

    // Act
    await leaderboard.whenGetting('fit', { levelId: 90001 }, 'later');

    // Assert
    leaderboard.thenUsernamesAre('earlier-level-player', 'later-level-player', 'lower-level-player')
      .thenItemsContainOnlyMetric('stars');

    // Act
    await leaderboard.whenGetting('sort', { levelId: 90002 }, 'later');

    // Assert
    leaderboard.thenUsernamesAre('earlier-level-player', 'later-level-player', 'lower-level-player')
      .thenItemsContainOnlyMetric('bestMoves');
  });

  it('should_preserve_global_total_and_ranks_when_limit_and_offset_are_applied', async () => {
    // Arrange
    const leaderboard = getBuilder();
    await leaderboard.givenUser('one', 'page-one')
      .then((current) => current.givenUser('two', 'page-two'))
      .then((current) => current.givenUser('three', 'page-three'));
    await leaderboard.givenScore('one', 'lines', 30, '2026-01-01T00:00:00.000Z');
    await leaderboard.givenScore('two', 'lines', 20, '2026-01-02T00:00:00.000Z');
    await leaderboard.givenScore('three', 'lines', 10, '2026-01-03T00:00:00.000Z');

    // Act
    await leaderboard.whenGetting('lines', { limit: 1, offset: 1 }, 'one');

    // Assert
    leaderboard.thenUsernamesAre('page-two').thenRanksAre(2).thenTotalIs(3);
  });

  it('should_isolate_level_rankings_and_return_empty_page_for_a_level_without_progress', async () => {
    // Arrange
    const leaderboard = getBuilder();
    await leaderboard.givenUser('player', 'isolated-player')
      .then((current) => current.givenUser('other', 'other-level-player'));
    await leaderboard.givenLevel('fit', 91001);
    await leaderboard.givenLevel('fit', 91002);
    await leaderboard.givenLevel('fit', 91003);
    await leaderboard.givenLevelResult('player', 'fit', 91001, 3, '2026-01-01T00:00:00.000Z');
    await leaderboard.givenLevelResult('other', 'fit', 91002, 1, '2026-01-01T00:00:00.000Z');

    // Act
    await leaderboard.whenGetting('fit', { levelId: 91001 }, 'player');

    // Assert
    leaderboard.thenUsernamesAre('isolated-player').thenTotalIs(1);

    // Act
    await leaderboard.whenGetting('fit', { levelId: 91002 }, 'player');

    // Assert
    leaderboard.thenUsernamesAre('other-level-player').thenTotalIs(1);

    // Act
    await leaderboard.whenGetting('fit', { levelId: 91003 }, 'player');

    // Assert
    leaderboard.thenBodyMatches({ gameId: 'fit', levelId: 91003, total: 0, items: [] });

    // Act
    await leaderboard.whenGetting('fit', { levelId: 91001, offset: 1 }, 'player');

    // Assert
    leaderboard.thenBodyMatches({ gameId: 'fit', levelId: 91001, total: 1, items: [] });
  });
});
