import type { ProgressEntryDto } from '../dtos/ProgressEntryDto.js';
import type { ProgressRecordDto } from '../dtos/ProgressRecordDto.js';
import type { ProgressEntry } from '../../domain/progress/ProgressEntry.js';
import { FitRecord } from '../../domain/progress/FitRecord.js';
import type { AnyProgressRecord } from '../../domain/progress/ProgressRecord.js';
import { ScoreRecord } from '../../domain/progress/ScoreRecord.js';

export class ProgressMapper {
  static toEntry(dto: ProgressEntryDto): ProgressEntry {
    return { ...dto };
  }

  static toResponse(record: AnyProgressRecord): ProgressRecordDto {
    if (record instanceof ScoreRecord) {
      return {
        gameId: record.getGameId() as 'lines' | 'merge',
        bestScore: record.bestScore,
        achievedAt: record.achievedAt?.toISOString() ?? null,
      };
    }
    if (record instanceof FitRecord) {
      return {
        gameId: 'fit',
        levels: record.levels.map((level) => ({
          levelId: level.levelId,
          stars: level.stars,
          achievedAt: level.achievedAt.toISOString(),
        })),
      };
    }
    return {
      gameId: 'sort',
      levels: record.levels.map((level) => ({
        levelId: level.levelId,
        bestMoves: level.bestMoves,
        achievedAt: level.achievedAt.toISOString(),
      })),
    };
  }
}
