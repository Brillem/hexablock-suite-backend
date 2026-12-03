import { DomainError, type DomainErrorDetail } from './DomainError.js';

export class ValidationError extends DomainError {
  constructor(
    message = 'The request is not valid.',
    details?: DomainErrorDetail[],
  ) {
    super('VALIDATION_ERROR', message, details);
  }
}
