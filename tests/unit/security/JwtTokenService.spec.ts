import { describe, it } from 'vitest';
import { JwtTokenServiceBuilder } from '../../support/builders/JwtTokenServiceBuilder.js';

describe('JwtTokenService', () => {
  it('should_verify_signed_principal_when_token_is_valid', () => {
    // Arrange
    const builder = new JwtTokenServiceBuilder().givenValidPrincipal();

    // Act
    builder.whenPrincipalIsSignedAndVerified();

    // Assert
    builder.thenVerifiedPrincipalMatches();
  });

  it('should_raise_unauthorized_when_token_is_invalid', () => {
    // Arrange
    const builder = new JwtTokenServiceBuilder().givenInvalidToken();

    // Act
    builder.whenTokenIsVerified();

    // Assert
    builder.thenUnauthorizedErrorWasRaised();
  });

  it('should_raise_unauthorized_when_token_has_expired', () => {
    // Arrange
    const builder = new JwtTokenServiceBuilder().givenExpiredToken();

    // Act
    builder.whenTokenIsVerified();

    // Assert
    builder.thenUnauthorizedErrorWasRaised();
  });
});
