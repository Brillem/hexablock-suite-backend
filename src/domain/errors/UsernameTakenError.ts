import { DomainError } from './DomainError.js';

export class UsernameTakenError extends DomainError {
  constructor(message = 'The username is already taken.') {
    super('USERNAME_TAKEN', message);
  }
}
