import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { HealthCheckBuilder } from '../support/builders/HealthCheckBuilder.js';

describe('GET /health', () => {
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
