import { describe, it } from 'vitest';
import { ErrorHandlerMiddlewareBuilder } from '../support/builders/ErrorHandlerMiddlewareBuilder.js';

describe('ErrorHandlerMiddleware', () => {
  it('should_map_validation_error_to_400_and_include_details_when_details_are_present', async () => {
    // Arrange
    const builder = new ErrorHandlerMiddlewareBuilder().givenValidationError();

    // Act
    await builder.whenErrorIsRaised();

    // Assert
    builder.thenStatusAndErrorBodyMatch().thenValidationDetailsAreIncluded();
  });

  it('should_map_unauthorized_error_to_401_and_omit_details_when_details_are_absent', async () => {
    // Arrange
    const builder = new ErrorHandlerMiddlewareBuilder().givenUnauthorizedError();

    // Act
    await builder.whenErrorIsRaised();

    // Assert
    builder.thenStatusAndErrorBodyMatch().thenDetailsAreOmitted();
  });

  it('should_map_invalid_credentials_error_to_401_when_credentials_are_invalid', async () => {
    // Arrange
    const builder = new ErrorHandlerMiddlewareBuilder().givenInvalidCredentialsError();

    // Act
    await builder.whenErrorIsRaised();

    // Assert
    builder.thenStatusAndErrorBodyMatch();
  });

  it('should_map_forbidden_error_to_403_when_role_is_not_allowed', async () => {
    // Arrange
    const builder = new ErrorHandlerMiddlewareBuilder().givenForbiddenError();

    // Act
    await builder.whenErrorIsRaised();

    // Assert
    builder.thenStatusAndErrorBodyMatch();
  });

  it('should_map_level_not_found_error_to_404_when_level_does_not_exist', async () => {
    // Arrange
    const builder = new ErrorHandlerMiddlewareBuilder().givenLevelNotFoundError();

    // Act
    await builder.whenErrorIsRaised();

    // Assert
    builder.thenStatusAndErrorBodyMatch();
  });

  it('should_map_username_taken_error_to_409_when_username_is_taken', async () => {
    // Arrange
    const builder = new ErrorHandlerMiddlewareBuilder().givenUsernameTakenError();

    // Act
    await builder.whenErrorIsRaised();

    // Assert
    builder.thenStatusAndErrorBodyMatch();
  });

  it('should_map_entry_type_mismatch_error_to_422_when_entry_type_does_not_match_game', async () => {
    // Arrange
    const builder = new ErrorHandlerMiddlewareBuilder().givenEntryTypeMismatchError();

    // Act
    await builder.whenErrorIsRaised();

    // Assert
    builder.thenStatusAndErrorBodyMatch();
  });
});
