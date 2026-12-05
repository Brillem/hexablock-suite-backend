import type { ProgressEntryDto } from './ProgressEntryDto.js';

export interface SyncProgressRequestDto {
  readonly entries: readonly ProgressEntryDto[];
}
