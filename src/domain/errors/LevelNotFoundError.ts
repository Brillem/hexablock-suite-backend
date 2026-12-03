import { DomainError } from './DomainError.js';

export class LevelNotFoundError extends DomainError {
  constructor(message = 'The requested level was not found.') {
    super('LEVEL_NOT_FOUND', message);
  }
}
