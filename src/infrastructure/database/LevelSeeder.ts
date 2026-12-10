import type { LevelRequestDto } from '../../adapters/dtos/LevelRequestDto.js';
import { LevelMapper } from '../../adapters/mappers/LevelMapper.js';
import type { ICommandService } from '../../application/ports/ICommandService.js';
import type { AuthPrincipal } from '../../application/security/AuthPrincipal.js';
import type { PutLevelCommand } from '../../application/use-cases/PutLevelCommand.js';
import type { PutLevelResult } from '../../application/use-cases/PutLevelResult.js';
import { ValidationError } from '../../domain/errors/ValidationError.js';
import type { LevelGameId } from '../../domain/shared/GameTypes.js';

export interface LevelFileEntry {
  readonly filePath: string;
  readonly content: string;
}

export interface ILevelFileSource {
  readJsonFiles(directory: string): Promise<LevelFileEntry[]>;
}

export interface SeedSummary {
  readonly created: number;
  readonly updated: number;
}

const SYSTEM_SEEDER_PRINCIPAL: AuthPrincipal = {
  userId: 'system-seeder',
  role: 'admin',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseLevelRequest(rawContent: string): {
  gameId: LevelGameId;
  levelId: number;
  dto: LevelRequestDto;
} {
  const parsed: unknown = JSON.parse(rawContent);
  if (!isRecord(parsed)) {
    throw new ValidationError('The level file must contain a JSON object.', [
      { field: 'body', message: 'Must be a JSON object.' },
    ]);
  }

  const gameId = parsed.gameId;
  if (gameId !== 'fit' && gameId !== 'sort') {
    throw new ValidationError('The level file has an unsupported gameId.', [
      { field: 'gameId', message: 'Must be fit or sort.' },
    ]);
  }

  const levelId = parsed.levelId;
  if (typeof levelId !== 'number' || !Number.isInteger(levelId) || levelId < 1) {
    throw new ValidationError('The level file has an invalid levelId.', [
      { field: 'levelId', message: 'Must be an integer greater than or equal to 1.' },
    ]);
  }

  const order = parsed.order;
  if (typeof order !== 'number' || !Number.isInteger(order) || order < 1) {
    throw new ValidationError('The level file has an invalid order.', [
      { field: 'order', message: 'Must be an integer greater than or equal to 1.' },
    ]);
  }

  if (!isRecord(parsed.board)) {
    throw new ValidationError('The level file must define a board object.', [
      { field: 'board', message: 'Must be a JSON object.' },
    ]);
  }

  if (gameId === 'fit') {
    if (!isRecord(parsed.fit) || !isRecord(parsed.fit.scoring)) {
      throw new ValidationError('The Fit level file must define a fit configuration.', [
        { field: 'fit', message: 'Must be a valid Fit configuration object.' },
      ]);
    }
  } else if (!isRecord(parsed.sort)) {
    throw new ValidationError('The Sort level file must define a sort configuration.', [
      { field: 'sort', message: 'Must be a valid Sort configuration object.' },
    ]);
  }

  return {
    gameId,
    levelId,
    dto: parsed as unknown as LevelRequestDto,
  };
}

export class LevelSeeder {
  constructor(
    private readonly fileSource: ILevelFileSource,
    private readonly putLevelService: ICommandService<
      PutLevelCommand<unknown>,
      PutLevelResult<unknown>
    >,
  ) {}

  async seedFromDirectory(directory: string): Promise<SeedSummary> {
    const files = await this.fileSource.readJsonFiles(directory);
    let created = 0;
    let updated = 0;

    for (const file of files) {
      try {
        const { gameId, levelId, dto } = parseLevelRequest(file.content);
        const command = LevelMapper.toPutCommand(
          gameId,
          levelId,
          dto,
          SYSTEM_SEEDER_PRINCIPAL,
        );
        const result = await this.putLevelService.execute(command);
        if (result.created) {
          created += 1;
        } else {
          updated += 1;
        }
      } catch (error: unknown) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(`Failed to seed level file '${file.filePath}': ${reason}`, {
          cause: error,
        });
      }
    }

    return { created, updated };
  }
}
