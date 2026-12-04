import type { StoredLevel } from '../../domain/levels/StoredLevel.js';

export interface PutLevelResult<TConfig> {
  readonly level: StoredLevel<TConfig>;
  readonly created: boolean;
}
