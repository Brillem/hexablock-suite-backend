import { describe, it } from 'vitest';
import { CorsIntegrationBuilder } from '../support/builders/CorsIntegrationBuilder.js';

describe('HTTP CORS configuration', () => {
  it('should_return_wildcard_allow_origin_when_cors_origin_is_star', async () => {
    // Arrange
    const builder = new CorsIntegrationBuilder().givenCorsOrigin('*');

    // Act
    await builder.whenSendingGetHealth('https://hexablock-app.example.com');

    // Assert
    builder.thenStatusIs(200).thenAllowOriginHeaderIs('*');
  });

  it('should_return_204_and_allow_authorization_and_content_type_when_preflight_options_is_requested', async () => {
    // Arrange
    const builder = new CorsIntegrationBuilder().givenCorsOrigin('*');

    // Act
    await builder.whenSendingPreflightOptions(
      '/progress/fit/entries',
      'https://hexablock-app.example.com',
      'POST',
      'Authorization, Content-Type',
    );

    // Assert
    builder
      .thenStatusIs(204)
      .thenAllowOriginHeaderIs('*')
      .thenPreflightAllowsConfiguredMethodsAndHeaders();
  });

  it('should_reflect_request_origin_when_origin_is_in_comma_separated_allowlist', async () => {
    // Arrange
    const builder = new CorsIntegrationBuilder().givenCorsOrigin(
      ' https://web.hexablock.app , , http://localhost:5173 ',
    );

    // Act
    await builder.whenSendingGetHealth('http://localhost:5173');

    // Assert
    builder.thenStatusIs(200).thenAllowOriginHeaderIs('http://localhost:5173');
  });

  it('should_omit_allow_origin_header_when_origin_is_not_in_comma_separated_allowlist', async () => {
    // Arrange
    const builder = new CorsIntegrationBuilder().givenCorsOrigin(
      'https://web.hexablock.app, http://localhost:5173',
    );

    // Act
    await builder.whenSendingGetHealth('https://evil.example.com');

    // Assert
    builder.thenStatusIs(200).thenAllowOriginHeaderIsAbsent();
  });
});
