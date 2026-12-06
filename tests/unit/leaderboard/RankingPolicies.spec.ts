import { describe, it } from 'vitest';
import { LeaderboardRankingPolicyBuilder } from '../../support/builders/LeaderboardRankingPolicyBuilder.js';
import { LeaderboardMother } from '../../support/mothers/LeaderboardMother.js';

describe('leaderboard ranking policies', () => {
  it('should_sort_best_scores_descending_when_game_is_lines_or_merge', () => {
    // Arrange
    const builder = new LeaderboardRankingPolicyBuilder().givenItems(
      LeaderboardMother.item('lines', { username: 'low', bestScore: 10 }),
      LeaderboardMother.item('lines', { username: 'high', bestScore: 50 }),
    );

    // Act
    builder.whenSortingFor('lines');

    // Assert
    builder.thenUsernamesAre('high', 'low').thenSupports('merge', true);
  });

  it('should_sort_stars_descending_when_game_is_fit', () => {
    // Arrange
    const builder = new LeaderboardRankingPolicyBuilder().givenItems(
      LeaderboardMother.item('fit', { username: 'one-star', stars: 1 }),
      LeaderboardMother.item('fit', { username: 'three-stars', stars: 3 }),
    );

    // Act
    builder.whenSortingFor('fit');

    // Assert
    builder.thenUsernamesAre('three-stars', 'one-star');
  });

  it('should_sort_fewest_moves_first_when_game_is_sort', () => {
    // Arrange
    const builder = new LeaderboardRankingPolicyBuilder().givenItems(
      LeaderboardMother.item('sort', { username: 'many', bestMoves: 20 }),
      LeaderboardMother.item('sort', { username: 'few', bestMoves: 4 }),
    );

    // Act
    builder.whenSortingFor('sort');

    // Assert
    builder.thenUsernamesAre('few', 'many');
  });

  it('should_order_equal_metrics_by_earlier_achievement_when_scores_tie', () => {
    // Arrange
    const builder = new LeaderboardRankingPolicyBuilder().givenItems(
      LeaderboardMother.item('lines', { username: 'later', bestScore: 9, achievedAt: new Date('2026-02-01Z') }),
      LeaderboardMother.item('lines', { username: 'earlier', bestScore: 9, achievedAt: new Date('2026-01-01Z') }),
    );

    // Act
    builder.whenSortingFor('lines');

    // Assert
    builder.thenUsernamesAre('earlier', 'later');
  });

  it('should_break_identical_metric_and_timestamp_by_username_when_values_are_equal', () => {
    // Arrange
    const builder = new LeaderboardRankingPolicyBuilder().givenItems(
      LeaderboardMother.item('lines', { username: 'zed', bestScore: 9 }),
      LeaderboardMother.item('lines', { username: 'amy', bestScore: 9 }),
    );

    // Act
    builder.whenSortingFor('lines');

    // Assert
    builder.thenUsernamesAre('amy', 'zed');
  });
});
