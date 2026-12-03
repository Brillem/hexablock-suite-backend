import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';
import { PostgresIntegrationBuilder } from '../support/builders/PostgresIntegrationBuilder.js';
import { CredentialsMother } from '../support/mothers/CredentialsMother.js';

describe('Auth endpoints with PostgreSQL 16', () => {
  let builder: PostgresIntegrationBuilder | undefined;

  function getBuilder(): PostgresIntegrationBuilder {
    if (!builder) {
      throw new Error('Auth integration setup did not initialize its builder.');
    }
    return builder;
  }

  beforeAll(async () => {
    builder = await PostgresIntegrationBuilder.create();
  });

  afterEach(async () => {
    await getBuilder().cleanup();
  });

  afterAll(async () => {
    await builder?.close();
  });

  it('should_register_player_and_return_verifiable_jwt_when_credentials_are_valid', async () => {
    // Arrange
    const credentials = {
      ...CredentialsMother.valid(),
      username: CredentialsMother.uniqueUsername(),
    };
    const postgres = getBuilder();

    // Act
    await postgres.whenRegistering(credentials);

    // Assert
    postgres.thenResponseStatusIs(201).thenAuthResponseHasVerifiableJwt(credentials.username);
    await postgres.thenUserIsPersistedAsHashedPlayer(
      credentials.username,
      credentials.password,
    );
  });

  it('should_return_conflict_when_registration_uses_existing_username', async () => {
    // Arrange
    const credentials = {
      ...CredentialsMother.valid(),
      username: CredentialsMother.uniqueUsername(),
    };
    const postgres = getBuilder();
    await postgres.givenRegisteredPlayer(credentials);

    // Act
    await postgres.whenRegistering(credentials);

    // Assert
    postgres.thenResponseErrorMatches(
      409,
      'USERNAME_TAKEN',
      'The username is already taken.',
    );
  });

  it('should_return_validation_details_when_username_is_invalid', async () => {
    // Arrange
    const credentials = CredentialsMother.valid();
    const postgres = getBuilder();

    // Act
    await postgres.whenRegistering({ ...credentials, username: 'bad-name' });

    // Assert
    postgres.thenValidationDetailsAre([
      {
        field: 'username',
        message: 'May contain only letters, numbers, and underscores.',
      },
    ]);
  });

  it('should_return_validation_details_when_password_is_invalid', async () => {
    // Arrange
    const credentials = {
      ...CredentialsMother.valid(),
      username: CredentialsMother.uniqueUsername(),
    };
    const postgres = getBuilder();

    // Act
    await postgres.whenRegistering({ ...credentials, password: 'short' });

    // Assert
    postgres.thenValidationDetailsAre([
      { field: 'password', message: 'Must be between 8 and 72 characters.' },
    ]);
  });

  it('should_return_validation_details_when_credentials_are_missing_or_have_wrong_types', async () => {
    // Arrange
    const postgres = getBuilder();

    // Act
    await postgres.whenLoggingIn({ username: 42 });

    // Assert
    postgres.thenValidationDetailsAre([
      { field: 'username', message: 'Is required and must be a string.' },
      { field: 'password', message: 'Is required and must be a string.' },
    ]);
  });

  it('should_log_in_and_return_verifiable_jwt_when_credentials_are_valid', async () => {
    // Arrange
    const credentials = {
      ...CredentialsMother.valid(),
      username: CredentialsMother.uniqueUsername(),
    };
    const postgres = getBuilder();
    await postgres.givenRegisteredPlayer(credentials);

    // Act
    await postgres.whenLoggingIn(credentials);

    // Assert
    postgres.thenResponseStatusIs(200).thenAuthResponseHasVerifiableJwt(credentials.username);
  });

  it('should_return_same_credentials_error_when_username_or_password_is_wrong', async () => {
    // Arrange
    const existingCredentials = {
      ...CredentialsMother.valid(),
      username: CredentialsMother.uniqueUsername(),
    };
    const unknownCredentials = {
      ...CredentialsMother.valid(),
      username: CredentialsMother.uniqueUsername(),
    };
    const postgres = getBuilder();
    await postgres.givenRegisteredPlayer(existingCredentials);

    // Act
    await postgres.whenLoggingIn(unknownCredentials);

    // Assert
    postgres.thenResponseErrorMatches(
      401,
      'INVALID_CREDENTIALS',
      'Wrong username or password.',
    );

    // Act
    await postgres.whenLoggingIn({
      ...existingCredentials,
      password: 'Different_123',
    });

    // Assert
    postgres.thenResponseErrorMatches(
      401,
      'INVALID_CREDENTIALS',
      'Wrong username or password.',
    );
  });
});
