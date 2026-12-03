import { DomainError } from './DomainError.js';

export class ForbiddenError extends DomainError {
  constructor(message = 'The requested action is forbidden.') {
    super('FORBIDDEN', message);
  }
}
