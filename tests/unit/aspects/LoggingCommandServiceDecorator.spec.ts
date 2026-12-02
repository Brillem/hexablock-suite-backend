import { afterEach, describe, it, vi } from 'vitest';
import { LoggingCommandServiceBuilder } from '../../support/builders/LoggingCommandServiceBuilder.js';

describe('LoggingCommandServiceDecorator', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should_log_command_input_output_and_duration_when_execution_succeeds', async () => {
    // Arrange
    const builder = new LoggingCommandServiceBuilder<void>()
      .givenHealthyStatus()
      .givenClockReturns(100, 125);

    // Act
    await builder.whenCommandExecutes(undefined);

    // Assert
    builder
      .thenReturnsHealthyStatus()
      .thenCommandWasReceived(undefined)
      .thenExecutionWasLogged(undefined, 25);
  });

  it('should_log_and_rethrow_error_when_execution_fails', async () => {
    // Arrange
    const failure = new Error('Health check failed.');
    const builder = new LoggingCommandServiceBuilder<void>()
      .givenCommandServiceRejects(failure)
      .givenClockReturns(200, 230);

    // Act
    await builder.whenCommandExecutes(undefined);

    // Assert
    builder
      .thenErrorWasRethrown(failure)
      .thenExecutionFailureWasLogged(failure, 30);
  });
});
