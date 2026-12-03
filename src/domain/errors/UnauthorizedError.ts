import { DomainError } from './DomainError.js';

export class UnauthorizedError extends DomainError {
  constructor(message = 'A valid token is required.') {
    super('UNAUTHORIZED', message);
  }
}
