import { describe, it } from 'vitest';
import { ProgressUseCaseBuilder } from '../../support/builders/ProgressUseCaseBuilder.js';

describe('Progress read use cases', () => {
  it('should_read_all_progress_when_the_user_is_authenticated', async () => {
    // Arrange
    const progress = new ProgressUseCaseBuilder();

    // Act
    await progress.whenReadingAll({
      authContext: { userId: 'player-1', role: 'player' },
    });

    // Assert
    progress.thenReadUsesUser('player-1');
  });

  it('should_read_one_game_when_the_user_is_authenticated', async () => {
    // Arrange
    const progress = new ProgressUseCaseBuilder();

    // Act
    await progress.whenReadingGame({
      authContext: { userId: 'player-2', role: 'player' },
      gameId: 'fit',
    });

    // Assert
    progress.thenReadUsesUser('player-2', 'fit');
  });

  it('should_return_an_empty_record_when_the_user_has_no_game_progress', async () => {
    // Arrange
    const progress = new ProgressUseCaseBuilder();

    // Act
    await progress.whenReadingGame({
      authContext: { userId: 'player-3', role: 'player' },
      gameId: 'lines',
    });

    // Assert
    progress
      .thenReadUsesUser('player-3', 'lines')
      .thenReadReturnsEmptyRecord('lines');
  });
});
