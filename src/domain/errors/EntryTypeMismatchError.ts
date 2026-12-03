import { DomainError } from './DomainError.js';

export class EntryTypeMismatchError extends DomainError {
  constructor(message = 'The entry type is not valid for this game.') {
    super('ENTRY_TYPE_MISMATCH', message);
  }
}
