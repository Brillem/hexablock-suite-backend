import { describe, it } from 'vitest';
import { AuthUseCaseBuilder } from '../../support/builders/AuthUseCaseBuilder.js';
import { CredentialsMother } from '../../support/mothers/CredentialsMother.js';

const credentials = CredentialsMother.valid();

describe('RegisterUserUseCase', () => {
  it('should_register_player_and_issue_jwt_when_credentials_are_valid', async () => {
    // Arrange
    const builder = new AuthUseCaseBuilder().givenRegistrationCanSucceed();

    // Act
    await builder.whenRegistrationExecutes(credentials);

    // Assert
    builder
      .thenReturnsAuthResult(credentials.username)
      .thenPasswordWasHashed()
      .thenTokenWasSigned();
  });

  it('should_reject_registration_when_username_is_taken', async () => {
    // Arrange
    const builder = new AuthUseCaseBuilder().givenUsernameAlreadyExists();

    // Act
    await builder.whenRegistrationExecutes(credentials);

    // Assert
    builder.thenUsernameTakenWasRaised();
  });

  it('should_reject_registration_when_password_is_invalid', async () => {
    // Arrange
    const builder = new AuthUseCaseBuilder();

    // Act
    await builder.whenRegistrationExecutes({ ...credentials, password: 'short' });

    // Assert
    builder.thenValidationDetailsAre('password');
  });

  it('should_reject_registration_when_password_exceeds_seventy_two_characters', async () => {
    // Arrange
    const builder = new AuthUseCaseBuilder();

    // Act
    await builder.whenRegistrationExecutes({
      ...credentials,
      password: 'a'.repeat(73),
    });

    // Assert
    builder.thenValidationDetailsAre('password');
  });

  it('should_reject_password_when_unicode_character_count_is_below_minimum', async () => {
    // Arrange
    const builder = new AuthUseCaseBuilder();

    // Act
    await builder.whenRegistrationExecutes({
      ...credentials,
      password: '😀'.repeat(4),
    });

    // Assert
    builder.thenValidationDetailsAre('password');
  });

  it('should_accept_password_when_unicode_character_count_is_within_contract', async () => {
    // Arrange
    const builder = new AuthUseCaseBuilder().givenRegistrationCanSucceed();
    const password = '😀'.repeat(37);

    // Act
    await builder.whenRegistrationExecutes({ ...credentials, password });

    // Assert
    builder.thenReturnsAuthResult(credentials.username);
  });
});

describe('LoginUseCase', () => {
  it('should_issue_jwt_when_credentials_are_valid', async () => {
    // Arrange
    const builder = new AuthUseCaseBuilder().givenLoginCanSucceed();

    // Act
    await builder.whenLoginExecutes(credentials);

    // Assert
    builder
      .thenReturnsAuthResult(credentials.username)
      .thenPasswordWasCompared()
      .thenTokenWasSigned();
  });

  it('should_reject_login_when_username_does_not_exist', async () => {
    // Arrange
    const builder = new AuthUseCaseBuilder().givenUsernameDoesNotExist();

    // Act
    await builder.whenLoginExecutes(credentials);

    // Assert
    builder.thenInvalidCredentialsWereRaised();
  });

  it('should_reject_login_when_password_does_not_match', async () => {
    // Arrange
    const builder = new AuthUseCaseBuilder().givenPasswordDoesNotMatch();

    // Act
    await builder.whenLoginExecutes(credentials);

    // Assert
    builder.thenInvalidCredentialsWereRaised().thenPasswordWasCompared();
  });
});
