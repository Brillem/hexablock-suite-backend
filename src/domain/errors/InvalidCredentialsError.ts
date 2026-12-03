import { DomainError } from './DomainError.js';

export class InvalidCredentialsError extends DomainError {
  constructor(message = 'Wrong username or password.') {
    super('INVALID_CREDENTIALS', message);
  }
}
