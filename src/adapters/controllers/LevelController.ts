import type { ICommandService } from '../../application/ports/ICommandService.js';
import type { AuthPrincipal } from '../../application/security/AuthPrincipal.js';
import type { GetLevelQuery } from '../../application/use-cases/GetLevelQuery.js';
import type { ListLevelsQuery } from '../../application/use-cases/ListLevelsQuery.js';
import type { PutLevelCommand } from '../../application/use-cases/PutLevelCommand.js';
import type { PutLevelResult } from '../../application/use-cases/PutLevelResult.js';
import type { FitLevelConfig } from '../../domain/levels/FitLevelConfig.js';
import type { SortLevelConfig } from '../../domain/levels/SortLevelConfig.js';
import type { StoredLevel } from '../../domain/levels/StoredLevel.js';
import type { LevelGameId } from '../../domain/shared/GameTypes.js';
import type { LevelRequestDto } from '../dtos/LevelRequestDto.js';
import type { StoredLevelResponseDto } from '../dtos/StoredLevelResponseDto.js';
import { LevelMapper } from '../mappers/LevelMapper.js';

type LevelConfig = FitLevelConfig | SortLevelConfig;

export class LevelController {
  constructor(
    private readonly listLevelsService: ICommandService<ListLevelsQuery, StoredLevel[]>,
    private readonly getLevelService: ICommandService<GetLevelQuery, StoredLevel>,
    private readonly putLevelService: ICommandService<
      PutLevelCommand<LevelConfig>,
      PutLevelResult<LevelConfig>
    >,
  ) {}

  async listByGame(
    gameId: LevelGameId,
    updatedSince?: string,
  ): Promise<StoredLevelResponseDto[]> {
    const levels = await this.listLevelsService.execute({
      gameId,
      ...(updatedSince === undefined ? {} : { updatedSince: new Date(updatedSince) }),
    });
    return levels.map((level) => LevelMapper.toResponse(level));
  }

  async getOne(
    gameId: LevelGameId,
    levelId: number,
  ): Promise<StoredLevelResponseDto> {
    const level = await this.getLevelService.execute({ gameId, levelId });
    return LevelMapper.toResponse(level);
  }

  async put(
    gameId: LevelGameId,
    levelId: number,
    dto: LevelRequestDto,
    principal: AuthPrincipal | null,
  ): Promise<{ dto: StoredLevelResponseDto; created: boolean }> {
    const command = LevelMapper.toPutCommand(gameId, levelId, dto, principal);
    const result = await this.putLevelService.execute(command);
    return { dto: LevelMapper.toResponse(result.level), created: result.created };
  }
}
