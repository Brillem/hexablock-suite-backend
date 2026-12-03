import type { ICommandService } from '../ports/ICommandService.js';
import type { IPasswordHasher } from '../ports/IPasswordHasher.js';
import type { ITokenService } from '../ports/ITokenService.js';
import type { IUserRepository } from '../ports/IUserRepository.js';
import { Username } from '../../domain/auth/Username.js';
import { InvalidCredentialsError } from '../../domain/errors/InvalidCredentialsError.js';
import type { AuthPrincipal } from '../security/AuthPrincipal.js';
import type { AuthResult } from './AuthResult.js';
import type { LoginCommand } from './LoginCommand.js';
import { validatePassword } from './AuthValidation.js';

export class LoginUseCase implements ICommandService<LoginCommand, AuthResult> {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(command: LoginCommand): Promise<AuthResult> {
    const username = Username.create(command.username);
    validatePassword(command.password);
    const user = await this.userRepo.findByUsername(username);
    if (!user || !(await this.passwordHasher.compare(command.password, user.getPasswordHash()))) {
      throw new InvalidCredentialsError('Wrong username or password.');
    }

    const principal: AuthPrincipal = { userId: user.getId(), role: user.getRole() };
    return {
      token: this.tokenService.sign(principal),
      user: {
        id: user.getId(),
        username: user.getUsername().getValue(),
      },
    };
  }
}
