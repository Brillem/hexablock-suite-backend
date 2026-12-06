export interface LeaderboardItemData {
  readonly rank?: number;
  readonly username: string;
  readonly bestScore?: number;
  readonly stars?: number;
  readonly bestMoves?: number;
  readonly achievedAt: Date;
}

export class LeaderboardItem {
  readonly rank: number;
  readonly username: string;
  readonly bestScore?: number;
  readonly stars?: number;
  readonly bestMoves?: number;
  readonly achievedAt: Date;

  constructor(data: LeaderboardItemData) {
    this.rank = data.rank ?? 0;
    this.username = data.username;
    if (data.bestScore !== undefined) this.bestScore = data.bestScore;
    if (data.stars !== undefined) this.stars = data.stars;
    if (data.bestMoves !== undefined) this.bestMoves = data.bestMoves;
    this.achievedAt = new Date(data.achievedAt);
  }

  withRank(rank: number): LeaderboardItem {
    return new LeaderboardItem({
      rank,
      username: this.username,
      ...(this.bestScore === undefined ? {} : { bestScore: this.bestScore }),
      ...(this.stars === undefined ? {} : { stars: this.stars }),
      ...(this.bestMoves === undefined ? {} : { bestMoves: this.bestMoves }),
      achievedAt: this.achievedAt,
    });
  }
}
