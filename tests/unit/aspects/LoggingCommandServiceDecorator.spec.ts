import { describe, it } from 'vitest';
import { LoggingCommandServiceBuilder } from '../../support/builders/LoggingCommandServiceBuilder.js';

describe('LoggingCommandServiceDecorator', () => {
  it('should_log_command_name_execution_id_and_duration_when_command_succeeds', async () => {
    // Arrange
    const builder = new LoggingCommandServiceBuilder<void>()
      .givenCommandName('HealthCheck')
      .givenHealthyStatus()
      .givenClockReturns(100, 125);

    // Act
    await builder.whenCommandExecutes(undefined);

    // Assert
    builder
      .thenReturnsExpectedResult()
      .thenCommandWasReceived(undefined)
      .thenSuccessExecutionWasLogged(25);
  });

  it('should_redact_sensitive_fields_in_input_and_output_when_logging_commands', async () => {
    // Arrange
    const builder = new LoggingCommandServiceBuilder()
      .givenSensitiveAuthScenario()
      .givenExecutionId('exec-auth-1')
      .givenClockReturns(10, 45);

    // Act
    await builder.whenCommandExecutes();

    // Assert
    builder.thenReturnsExpectedResult().thenSensitiveFieldsWereRedacted();
  });

  it('should_log_warning_with_slow_flag_when_execution_exceeds_slow_threshold', async () => {
    // Arrange
    const builder = new LoggingCommandServiceBuilder<void>()
      .givenCommandName('SyncProgress')
      .givenHealthyStatus()
      .givenSlowThreshold(500)
      .givenExecutionId('exec-slow-1')
      .givenClockReturns(100, 650);

    // Act
    await builder.whenCommandExecutes(undefined);

    // Assert
    builder.thenReturnsExpectedResult().thenSlowExecutionWarningWasLogged(550);
  });

  it('should_log_warn_with_domain_error_code_and_rethrow_when_domain_error_is_thrown', async () => {
    // Arrange
    const builder = new LoggingCommandServiceBuilder()
      .givenInvalidCredentialsDomainError()
      .givenExecutionId('exec-dom-1')
      .givenClockReturns(200, 284);

    // Act
    await builder.whenCommandExecutes({ username: 'player_one', password: 'wrong-password' });

    // Assert
    builder.thenExpectedErrorWasRethrown().thenDomainErrorWarningWasLogged(84);
  });

  it('should_log_error_with_stack_and_rethrow_when_unexpected_error_is_thrown', async () => {
    // Arrange
    const builder = new LoggingCommandServiceBuilder<void>()
      .givenCommandName('GetAllProgress')
      .givenUnexpectedError('Database connection reset.')
      .givenExecutionId('exec-err-1')
      .givenClockReturns(300, 342);

    // Act
    await builder.whenCommandExecutes(undefined);

    // Assert
    builder.thenExpectedErrorWasRethrown().thenUnexpectedErrorWasLoggedWithStack(42);
  });

  it('should_truncate_large_arrays_when_logging_result', async () => {
    // Arrange
    const builder = new LoggingCommandServiceBuilder()
      .givenLargeArrayResult(12)
      .givenExecutionId('exec-arr-1')
      .givenClockReturns(500, 535);

    // Act
    await builder.whenCommandExecutes({ gameId: 'lines' });

    // Assert
    builder.thenReturnsExpectedResult().thenLargeArrayWasSummarizedInLog(12);
  });
});
