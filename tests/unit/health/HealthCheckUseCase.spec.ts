import { describe, it } from 'vitest';
import { HealthCheckBuilder } from '../../support/builders/HealthCheckBuilder.js';

describe('HealthCheckUseCase', () => {
  it('should_return_health_status_when_health_check_succeeds', async () => {
    // Arrange
    const builder = new HealthCheckBuilder().givenHealthyStatus();

    // Act
    await builder.whenUseCaseExecutes();

    // Assert
    builder.thenReturnsHealthyStatus().thenPortWasChecked();
  });
});
