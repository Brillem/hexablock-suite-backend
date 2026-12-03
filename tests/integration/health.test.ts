import { describe, it } from 'vitest';
import { HealthCheckBuilder } from '../support/builders/HealthCheckBuilder.js';

describe('HTTP unknown routes', () => {
  it('should_return_consistent_json_error_when_route_does_not_exist', async () => {
    // Arrange
    const builder = new HealthCheckBuilder().givenHealthyStatus();

    // Act
    await builder.whenRequestingMissingRoute();

    // Assert
    builder.thenNotFoundErrorIsReturned();
  });
});
