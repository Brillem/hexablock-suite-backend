import { describe, it } from 'vitest';
import { UsernameBuilder } from '../../support/builders/UsernameBuilder.js';

describe('Username', () => {
  it('should_create_username_when_value_matches_contract', () => {
    // Arrange
    const builder = new UsernameBuilder();

    // Act
    builder.whenUsernameIsCreated('Player_42');

    // Assert
    builder.thenUsernameHasValue('Player_42').thenUsernameEqualsMother();
  });

  it('should_reject_username_when_length_is_out_of_range', () => {
    // Arrange
    const builder = new UsernameBuilder();

    // Act
    builder.whenUsernameIsCreated('ab');

    // Assert
    builder.thenValidationDetailsAre('username');
  });

  it('should_reject_username_when_length_exceeds_twenty_characters', () => {
    // Arrange
    const builder = new UsernameBuilder();

    // Act
    builder.whenUsernameIsCreated('UsernameLongerThanTwenty');

    // Assert
    builder.thenValidationDetailsAre('username');
  });

  it('should_reject_username_when_pattern_contains_unsupported_characters', () => {
    // Arrange
    const builder = new UsernameBuilder();

    // Act
    builder.whenUsernameIsCreated('bad-name');

    // Assert
    builder.thenValidationDetailsAre('username');
  });
});
