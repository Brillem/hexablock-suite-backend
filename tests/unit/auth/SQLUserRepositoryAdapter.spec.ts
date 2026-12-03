import { describe, it } from 'vitest';
import { Username } from '../../../src/domain/auth/Username.js';
import { SQLUserRepositoryAdapterBuilder } from '../../support/builders/SQLUserRepositoryAdapterBuilder.js';

const row = {
  id: 'e87e3da7-2509-42b8-82d0-28e5ca4a7b3b',
  username: 'Player_42',
  password_hash: '$2b$10$fake-hash',
  role: 'player' as const,
  created_at: '2026-01-02T03:04:05.000Z',
};

describe('SQLUserRepositoryAdapter', () => {
  it('should_map_user_row_when_user_is_found_by_id', async () => {
    // Arrange
    const builder = new SQLUserRepositoryAdapterBuilder().givenUserRows(row);

    // Act
    await builder.whenUserIsFoundById(row.id);

    // Assert
    builder.thenUserMatchesMother();
  });

  it('should_query_by_username_value_when_user_is_found_by_username', async () => {
    // Arrange
    const username = Username.create(row.username);
    const builder = new SQLUserRepositoryAdapterBuilder().givenUserRows(row);

    // Act
    await builder.whenUserIsFoundByUsername(username);

    // Assert
    builder.thenUserMatchesMother().thenUsernameQueryUses(username);
  });

  it('should_return_null_when_user_row_does_not_exist', async () => {
    // Arrange
    const builder = new SQLUserRepositoryAdapterBuilder().givenUserRows();

    // Act
    await builder.whenUserIsFoundById(row.id);

    // Assert
    builder.thenUserIsNull();
  });

  it('should_parameterize_user_data_when_user_is_saved', async () => {
    // Arrange
    const builder = new SQLUserRepositoryAdapterBuilder().givenSaveReturnsUser();

    // Act
    await builder.whenUserIsSaved();

    // Assert
    builder.thenUserInsertWasParameterized();
  });

  it('should_raise_an_error_when_save_returns_no_row', async () => {
    // Arrange
    const builder = new SQLUserRepositoryAdapterBuilder();

    // Act
    await builder.whenUserIsSaved();

    // Assert
    builder.thenSaveFailureWasRaised();
  });

  it('should_translate_unique_violation_when_username_conflicts', async () => {
    // Arrange
    const builder = new SQLUserRepositoryAdapterBuilder().givenDatabaseRejects({ code: '23505' });

    // Act
    await builder.whenUserIsSaved();

    // Assert
    builder.thenUsernameTakenWasRaised();
  });
});
