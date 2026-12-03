import { describe, it } from 'vitest';
import { HealthCheckDriverBuilder } from '../../support/builders/HealthCheckDriverBuilder.js';

describe('HealthCheckDriver', () => {
  it('should_return_healthy_status_when_database_query_succeeds', async () => {
    // Arrange
    const builder = new HealthCheckDriverBuilder();

    // Act
    await builder.whenHealthCheckRuns();

    // Assert
    builder.thenReturnsHealthyStatus().thenDatabaseWasQueried();
  });

  it('should_propagate_database_error_when_database_query_fails', async () => {
    // Arrange
    const error = new Error('Database unavailable.');
    const builder = new HealthCheckDriverBuilder().givenDatabaseQueryRejects(error);

    // Act
    await builder.whenHealthCheckRuns();

    // Assert
    builder.thenPropagatesDatabaseError(error);
  });
});
