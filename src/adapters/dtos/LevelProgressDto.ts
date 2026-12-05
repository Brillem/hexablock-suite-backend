export interface LevelProgressDto {
  readonly levelId: number;
  readonly stars?: number;
  readonly bestMoves?: number;
  readonly achievedAt: string;
}
