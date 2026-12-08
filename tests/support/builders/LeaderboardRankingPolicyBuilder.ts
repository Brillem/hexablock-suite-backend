import { expect } from 'vitest';
import { FewestMovesRankingPolicy } from '../../../src/domain/leaderboard/FewestMovesRankingPolicy.js';
import { HighScoreRankingPolicy } from '../../../src/domain/leaderboard/HighScoreRankingPolicy.js';
import { StarsRankingPolicy } from '../../../src/domain/leaderboard/StarsRankingPolicy.js';
import type { IRankingPolicy } from '../../../src/domain/leaderboard/IRankingPolicy.js';
import type { LeaderboardItem } from '../../../src/domain/leaderboard/LeaderboardItem.js';
import type { GameId } from '../../../src/domain/shared/GameTypes.js';

export class LeaderboardRankingPolicyBuilder {
  private readonly highScorePolicy: IRankingPolicy = new HighScoreRankingPolicy();
  private readonly starsPolicy: IRankingPolicy = new StarsRankingPolicy();
  private readonly movesPolicy: IRankingPolicy = new FewestMovesRankingPolicy();
  private readonly items: LeaderboardItem[] = [];
  private sorted: LeaderboardItem[] = [];

  givenItems(...items: LeaderboardItem[]): this {
    this.items.push(...items);
    return this;
  }

  whenSortingFor(gameId: GameId): this {
    const policy = [this.highScorePolicy, this.starsPolicy, this.movesPolicy]
      .find((candidate) => candidate.supports(gameId));
    if (!policy) throw new Error(`No policy supports '${gameId}'.`);
    this.sorted = [...this.items].sort(policy.compare.bind(policy));
    return this;
  }

  thenUsernamesAre(...usernames: string[]): this {
    expect(this.sorted.map((item) => item.username)).toEqual(usernames);
    return this;
  }

  thenSupports(gameId: GameId, expected: boolean): this {
    const policies = [this.highScorePolicy, this.starsPolicy, this.movesPolicy];
    expect(policies.some((policy) => policy.supports(gameId))).toBe(expected);
    return this;
  }
}
