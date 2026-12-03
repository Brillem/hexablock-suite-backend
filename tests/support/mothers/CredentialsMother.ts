import type { LoginCommand } from '../../../src/application/use-cases/LoginCommand.js';
import type { RegisterCommand } from '../../../src/application/use-cases/RegisterCommand.js';

export class CredentialsMother {
  static valid(): RegisterCommand & LoginCommand {
    return {
      username: 'Player_42',
      password: 'Password_123',
    };
  }
}
