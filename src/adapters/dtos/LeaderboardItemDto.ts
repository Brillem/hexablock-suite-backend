export interface LeaderboardItemDto {
  readonly rank: number;
  readonly username: string;
  readonly achievedAt: string;
  readonly bestScore?: number;
  readonly stars?: number;
  readonly bestMoves?: number;
}
