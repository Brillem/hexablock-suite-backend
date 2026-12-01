import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { HealthCheckBuilder } from '../support/builders/HealthCheckBuilder.js';

describe('GET /health', () => {
  it('should_return_200_and_health_status_when_service_is_healthy', async () => {
    // Arrange
    const app = new HealthCheckBuilder().givenHealthyStatus().buildApp();

    // Act
    const response = await request(app).get('/health');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('should_return_consistent_json_error_when_route_does_not_exist', async () => {
    // Arrange
    const app = new HealthCheckBuilder()
      .givenHealthyStatus()
      .buildApp();

    // Act
    const response = await request(app).get('/missing');

    // Assert
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'The requested resource was not found.',
      },
    });
  });
});
