import { randomUUID } from 'node:crypto';
import type { ICommandService } from '../ports/ICommandService.js';
import type { IPasswordHasher } from '../ports/IPasswordHasher.js';
import type { ITokenService } from '../ports/ITokenService.js';
import type { IUserRepository } from '../ports/IUserRepository.js';
import { User } from '../../domain/auth/User.js';
import { Username } from '../../domain/auth/Username.js';
import { UsernameTakenError } from '../../domain/errors/UsernameTakenError.js';
import type { AuthPrincipal } from '../security/AuthPrincipal.js';
import type { AuthResult } from './AuthResult.js';
import type { RegisterCommand } from './RegisterCommand.js';
import { validatePassword } from './AuthValidation.js';

export class RegisterUserUseCase implements ICommandService<RegisterCommand, AuthResult> {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(command: RegisterCommand): Promise<AuthResult> {
    const username = Username.create(command.username);
    validatePassword(command.password);
    if (await this.userRepo.findByUsername(username)) {
      throw new UsernameTakenError('The username is already taken.');
    }

    const passwordHash = await this.passwordHasher.hash(command.password);
    const user = new User(randomUUID(), username, passwordHash, 'player', new Date());
    const savedUser = await this.userRepo.save(user);
    const principal: AuthPrincipal = {
      userId: savedUser.getId(),
      role: savedUser.getRole(),
    };

    return {
      token: this.tokenService.sign(principal),
      user: {
        id: savedUser.getId(),
        username: savedUser.getUsername().getValue(),
      },
    };
  }
}
