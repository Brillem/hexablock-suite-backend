import { EntryTypeMismatchError } from '../../../src/domain/errors/EntryTypeMismatchError.js';
import { ForbiddenError } from '../../../src/domain/errors/ForbiddenError.js';
import { InvalidCredentialsError } from '../../../src/domain/errors/InvalidCredentialsError.js';
import { LevelNotFoundError } from '../../../src/domain/errors/LevelNotFoundError.js';
import { UnauthorizedError } from '../../../src/domain/errors/UnauthorizedError.js';
import { UsernameTakenError } from '../../../src/domain/errors/UsernameTakenError.js';
import { ValidationError } from '../../../src/domain/errors/ValidationError.js';

export class DomainErrorMother {
  static validation(): ValidationError {
    return new ValidationError('The request is not valid.', [
      { field: 'fit.scoring.maxMoves', message: 'Must contain 3 increasing values.' },
    ]);
  }

  static unauthorized(): UnauthorizedError {
    return new UnauthorizedError('A valid token is required.');
  }

  static invalidCredentials(): InvalidCredentialsError {
    return new InvalidCredentialsError('Wrong username or password.');
  }

  static forbidden(): ForbiddenError {
    return new ForbiddenError('Updating levels requires the admin role.');
  }

  static levelNotFound(): LevelNotFoundError {
    return new LevelNotFoundError("Level 'fit-99' does not exist.");
  }

  static usernameTaken(): UsernameTakenError {
    return new UsernameTakenError('The username is already taken.');
  }

  static entryTypeMismatch(): EntryTypeMismatchError {
    return new EntryTypeMismatchError("Entry type 'score' is not valid for game 'fit'.");
  }
}
