import { describe, it } from 'vitest';
import { SQLLeaderboardRepositoryAdapterBuilder } from '../../support/builders/SQLLeaderboardRepositoryAdapterBuilder.js';

describe('SQLLeaderboardRepositoryAdapter', () => {
  it('should_query_joined_score_rows_and_total_with_parameterized_pagination_when_game_is_lines', async () => {
    // Arrange
    const builder = new SQLLeaderboardRepositoryAdapterBuilder().givenResponses(
      [{ total: 3 }],
      [{ username: 'player', best_score: 80, achieved_at: '2026-01-01T00:00:00.000Z' }],
    );

    // Act
    await builder.whenFindingPage('lines', undefined, 5, 2);

    // Assert
    builder.thenPageMatches({ total: 3, items: [{ bestScore: 80 }] })
      .thenQueryCountIs(2).thenQueryIncludes('JOIN users')
      .thenQueryIncludes('ORDER BY p.best_score DESC, p.achieved_at ASC, u.username COLLATE "C" ASC')
      .thenQueryIncludes('LIMIT $2 OFFSET $3')
      .thenParametersAre(0, 'lines').thenParametersAre(1, 'lines', 5, 2);
  });

  it('should_query_fit_metric_with_level_filter_and_global_count_when_game_is_fit', async () => {
    // Arrange
    const builder = new SQLLeaderboardRepositoryAdapterBuilder().givenResponses(
      [{ total: '6' }],
      [{ username: 'player', stars: 3, achieved_at: new Date('2026-01-01T00:00:00.000Z') }],
    );

    // Act
    await builder.whenFindingPage('fit', 2, 10, 0);

    // Assert
    builder.thenPageMatches({ total: 6, items: [{ stars: 3 }] })
      .thenQueryIncludes('p.level_id = $2').thenQueryIncludes('p.stars DESC')
      .thenQueryIncludes('p.achieved_at ASC, u.username COLLATE "C" ASC').thenParametersAre(0, 'fit', 2);
  });

  it('should_query_moves_ascending_and_map_timestamp_when_game_is_sort', async () => {
    // Arrange
    const builder = new SQLLeaderboardRepositoryAdapterBuilder().givenResponses(
      [{ total: 1 }],
      [{ username: 'player', best_moves: 5, achieved_at: '2026-01-01T00:00:00.000Z' }],
    );

    // Act
    await builder.whenFindingPage('sort', 4);

    // Assert
    builder.thenPageHasMetric('bestMoves').thenQueryIncludes('best_moves ASC')
      .thenPageMatches({ items: [{ achievedAt: new Date('2026-01-01T00:00:00.000Z') }] });
  });

  it('should_keep_game_filter_values_out_of_sql_text_when_parameters_are_supplied', async () => {
    // Arrange
    const builder = new SQLLeaderboardRepositoryAdapterBuilder().givenResponses([{ total: 0 }], []);

    // Act
    await builder.whenFindingPage('merge');

    // Assert
    builder.thenQueryIsParameterized().thenParametersAre(0, 'merge');
  });
});
