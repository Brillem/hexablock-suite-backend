import { describe, it } from 'vitest';
import { AuthorizationCommandServiceBuilder } from '../../support/builders/AuthorizationCommandServiceBuilder.js';

describe('AuthorizationCommandServiceDecorator', () => {
  it('should_invoke_decoratee_when_authenticated_role_is_allowed', async () => {
    // Arrange
    const builder = new AuthorizationCommandServiceBuilder()
      .givenAdminCommand()
      .givenAllowedRoles('admin');

    // Act
    await builder.whenCommandExecutes();

    // Assert
    builder.thenDecorateeReturnsCompleted().thenDecorateeWasInvoked();
  });

  it('should_raise_unauthorized_without_invoking_decoratee_when_auth_context_is_null', async () => {
    // Arrange
    const builder = new AuthorizationCommandServiceBuilder()
      .givenUnauthenticatedCommand()
      .givenAllowedRoles('admin');

    // Act
    await builder.whenCommandExecutes();

    // Assert
    builder.thenUnauthorizedErrorWasRaisedWithoutInvokingDecoratee();
  });

  it('should_raise_forbidden_without_invoking_decoratee_when_role_is_not_allowed', async () => {
    // Arrange
    const builder = new AuthorizationCommandServiceBuilder()
      .givenPlayerCommand()
      .givenAllowedRoles('admin');

    // Act
    await builder.whenCommandExecutes();

    // Assert
    builder.thenForbiddenErrorWasRaisedWithoutInvokingDecoratee();
  });
});
