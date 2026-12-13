import { describe, it } from 'vitest';
import { ProgressUseCaseBuilder } from '../../support/builders/ProgressUseCaseBuilder.js';
import { ProgressMother } from '../../support/mothers/ProgressMother.js';

describe('SyncProgressUseCase', () => {
  it('should_reject_every_mismatched_entry_when_any_entry_type_is_invalid', async () => {
    // Arrange
    const progress = new ProgressUseCaseBuilder()
      .givenSync('fit', ProgressMother.ratedEntry(1), ProgressMother.scoreEntry());

    // Act
    await progress.whenSyncing();

    // Assert
    progress
      .thenErrorMatches(
        'EntryTypeMismatchError',
        "Entry type 'score' is not valid for game 'fit'.",
      )
      .thenCheckedUniqueLevels()
      .thenNoSaveOccurred();
  });

  it('should_check_each_unique_level_when_entries_repeat_level_ids', async () => {
    // Arrange
    const progress = new ProgressUseCaseBuilder()
      .givenLevelExists('fit', 2)
      .givenLevelExists('fit', 1)
      .givenSync('fit', ProgressMother.ratedEntry(2), ProgressMother.ratedEntry(1), ProgressMother.ratedEntry(2));

    // Act
    await progress.whenSyncing();

    // Assert
    progress
      .thenCheckedUniqueLevels(2, 1)
      .thenLoadedForUser('player-1', 'fit')
      .thenSyncReturnsRecord()
      .thenSavedOnceAtInjectedTime();
  });

  it('should_not_save_any_entry_when_a_referenced_level_is_missing', async () => {
    // Arrange
    const progress = new ProgressUseCaseBuilder()
      .givenLevelExists('sort', 1)
      .givenSync('sort', ProgressMother.completedEntry(1), ProgressMother.completedEntry(99));

    // Act
    await progress.whenSyncing();

    // Assert
    progress
      .thenErrorMatches('LevelNotFoundError', "Level 'sort-99' does not exist.")
      .thenCheckedUniqueLevels(1, 99)
      .thenNoSaveOccurred();
  });

  it('should_sync_score_entries_when_the_game_has_no_levels', async () => {
    // Arrange
    const progress = new ProgressUseCaseBuilder()
      .givenSync('merge', ProgressMother.scoreEntry(120));

    // Act
    await progress.whenSyncing();

    // Assert
    progress
      .thenCheckedUniqueLevels()
      .thenLoadedForUser('player-1', 'merge')
      .thenSyncReturnsRecord()
      .thenSavedOnceAtInjectedTime();
  });

  it('should_merge_and_save_an_existing_record_when_a_score_improves', async () => {
    // Arrange
    const progress = new ProgressUseCaseBuilder()
      .givenStoredRecord(ProgressMother.score(
        'lines',
        80,
        new Date('2026-01-01T00:00:00.000Z'),
        'player-1',
      ))
      .givenSync('lines', ProgressMother.scoreEntry(120));

    // Act
    await progress.whenSyncing();

    // Assert
    progress
      .thenLoadedForUser('player-1', 'lines')
      .thenSavedScoreIs(120)
      .thenSavedOnceAtInjectedTime();
  });

  it('should_reject_a_best_tile_when_the_game_is_lines', async () => {
    // Arrange
    const progress = new ProgressUseCaseBuilder()
      .givenSync('lines', ProgressMother.tileEntry(120, 256));

    // Act
    await progress.whenSyncing();

    // Assert
    progress
      .thenErrorMatches(
        'EntryTypeMismatchError',
        "Field 'bestTile' is not valid for game 'lines'.",
      )
      .thenNoSaveOccurred();
  });

  it('should_save_the_best_tile_when_a_merge_entry_carries_one', async () => {
    // Arrange
    const progress = new ProgressUseCaseBuilder()
      .givenSync('merge', ProgressMother.tileEntry(120, 256));

    // Act
    await progress.whenSyncing();

    // Assert
    progress
      .thenSavedScoreIs(120)
      .thenSavedBestTileIs(256)
      .thenSavedOnceAtInjectedTime();
  });
});
