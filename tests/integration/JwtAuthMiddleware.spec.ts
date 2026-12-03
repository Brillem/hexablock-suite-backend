import { describe, it } from 'vitest';
import { JwtAuthMiddlewareBuilder } from '../support/builders/JwtAuthMiddlewareBuilder.js';

describe('JwtAuthMiddleware', () => {
  it('should_continue_with_null_principal_when_authorization_header_is_missing', async () => {
    // Arrange
    const builder = new JwtAuthMiddlewareBuilder().givenNoAuthorizationHeader();

    // Act
    await builder.whenProtectedRouteIsRequested();

    // Assert
    builder.thenRequestContinuedWithoutPrincipal();
  });

  it('should_attach_principal_when_bearer_token_is_valid', async () => {
    // Arrange
    const builder = new JwtAuthMiddlewareBuilder().givenValidBearerToken();

    // Act
    await builder.whenProtectedRouteIsRequested();

    // Assert
    builder.thenPrincipalWasAttached();
  });

  it('should_delegate_unauthorized_error_when_authorization_scheme_is_not_bearer', async () => {
    // Arrange
    const builder = new JwtAuthMiddlewareBuilder().givenNonBearerAuthorization();

    // Act
    await builder.whenProtectedRouteIsRequested();

    // Assert
    builder.thenUnauthorizedResponseWasDelegated();
  });

  it('should_delegate_unauthorized_error_when_bearer_token_is_invalid', async () => {
    // Arrange
    const builder = new JwtAuthMiddlewareBuilder().givenInvalidBearerToken();

    // Act
    await builder.whenProtectedRouteIsRequested();

    // Assert
    builder.thenUnauthorizedResponseWasDelegated();
  });

  it('should_delegate_unauthorized_error_when_bearer_token_has_expired', async () => {
    // Arrange
    const builder = new JwtAuthMiddlewareBuilder().givenExpiredBearerToken();

    // Act
    await builder.whenProtectedRouteIsRequested();

    // Assert
    builder.thenUnauthorizedResponseWasDelegated();
  });

  it('should_keep_public_route_available_when_authorization_header_is_missing', async () => {
    // Arrange
    const builder = new JwtAuthMiddlewareBuilder().givenNoAuthorizationHeader();

    // Act
    await builder.whenPublicRouteIsRequested();

    // Assert
    builder.thenPublicRouteRemainsAvailable();
  });
});
