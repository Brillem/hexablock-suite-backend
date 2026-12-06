import { describe, it } from 'vitest';
import { GetLeaderboardUseCaseBuilder } from '../../support/builders/GetLeaderboardUseCaseBuilder.js';
import { LeaderboardMother } from '../../support/mothers/LeaderboardMother.js';

describe('GetLeaderboardUseCase', () => {
  it('should_reject_missing_authentication_when_principal_is_null', async () => {
    // Arrange
    const builder = new GetLeaderboardUseCaseBuilder().givenQuery({
      authContext: null, gameId: 'lines', limit: 20, offset: 0,
    });

    // Act
    await builder.whenExecuting();

    // Assert
    builder.thenErrorMatches('UNAUTHORIZED', 'A valid token is required.').thenRepositoryWasNotCalled();
  });

  it('should_reject_missing_level_id_when_game_uses_levels', async () => {
    // Arrange
    const builder = new GetLeaderboardUseCaseBuilder().givenQuery({
      authContext: { userId: 'player-1', role: 'player' }, gameId: 'fit', limit: 20, offset: 0,
    });

    // Act
    await builder.whenExecuting();

    // Assert
    builder.thenValidationDetailIs('levelId', 'Is required for fit and sort.').thenRepositoryWasNotCalled();
  });

  it('should_reject_level_id_when_game_does_not_use_levels', async () => {
    // Arrange
    const builder = new GetLeaderboardUseCaseBuilder().givenQuery({
      authContext: { userId: 'player-1', role: 'player' }, gameId: 'merge', levelId: 1, limit: 20, offset: 0,
    });

    // Act
    await builder.whenExecuting();

    // Assert
    builder.thenValidationDetailIs('levelId', 'Is not allowed for lines and merge.').thenRepositoryWasNotCalled();
  });

  it('should_return_level_not_found_when_requested_level_does_not_exist', async () => {
    // Arrange
    const builder = new GetLeaderboardUseCaseBuilder().givenQuery({
      authContext: { userId: 'player-1', role: 'player' }, gameId: 'fit', levelId: 9, limit: 20, offset: 0,
    });

    // Act
    await builder.whenExecuting();

    // Assert
    builder.thenErrorMatches('LEVEL_NOT_FOUND', "Level 'fit-9' does not exist.")
      .thenLevelWasChecked('fit', 9).thenRepositoryWasNotCalled();
  });

  it('should_return_sorted_page_with_global_ranks_when_offset_is_nonzero', async () => {
    // Arrange
    const builder = new GetLeaderboardUseCaseBuilder()
      .givenQuery({
        authContext: { userId: 'player-1', role: 'player' }, gameId: 'lines', limit: 2, offset: 4,
      })
      .givenItems(12,
        LeaderboardMother.item('lines', { username: 'lower', bestScore: 20 }),
        LeaderboardMother.item('lines', { username: 'higher', bestScore: 30 }),
      );

    // Act
    await builder.whenExecuting();

    // Assert
    builder.thenPageMatches({ gameId: 'lines', total: 12, items: [{ username: 'higher' }, { username: 'lower' }] })
      .thenRanksAre(5, 6).thenRepositoryReceived(2, 4);
  });

  it('should_return_empty_page_and_preserve_global_total_when_no_rows_exist', async () => {
    // Arrange
    const builder = new GetLeaderboardUseCaseBuilder().givenItems(0);

    // Act
    await builder.whenExecuting();

    // Assert
    builder.thenPageMatches({ gameId: 'lines', total: 0, items: [] }).thenRanksAre();
  });

  it('should_require_existing_level_and_forward_limit_when_level_ranking_is_requested', async () => {
    // Arrange
    const builder = new GetLeaderboardUseCaseBuilder()
      .givenQuery({
        authContext: { userId: 'player-1', role: 'player' }, gameId: 'sort', levelId: 3, limit: 7, offset: 0,
      })
      .givenLevelExists('sort', 3)
      .givenItems(1, LeaderboardMother.item('sort', { bestMoves: 8 }));

    // Act
    await builder.whenExecuting();

    // Assert
    builder.thenLevelWasChecked('sort', 3).thenRepositoryReceived(7, 0)
      .thenPageMatches({ levelId: 3, total: 1 });
  });
});
