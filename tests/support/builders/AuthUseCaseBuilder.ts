import { expect, vi } from 'vitest';
import type { IPasswordHasher } from '../../../src/application/ports/IPasswordHasher.js';
import type { ITokenService } from '../../../src/application/ports/ITokenService.js';
import type { IUserRepository } from '../../../src/application/ports/IUserRepository.js';
import type { AuthResult } from '../../../src/application/use-cases/AuthResult.js';
import type { LoginCommand } from '../../../src/application/use-cases/LoginCommand.js';
import { LoginUseCase } from '../../../src/application/use-cases/LoginUseCase.js';
import type { RegisterCommand } from '../../../src/application/use-cases/RegisterCommand.js';
import { RegisterUserUseCase } from '../../../src/application/use-cases/RegisterUserUseCase.js';
import { InvalidCredentialsError } from '../../../src/domain/errors/InvalidCredentialsError.js';
import { UsernameTakenError } from '../../../src/domain/errors/UsernameTakenError.js';
import { ValidationError } from '../../../src/domain/errors/ValidationError.js';
import { UserMother } from '../mothers/UserMother.js';

export class AuthUseCaseBuilder {
  private readonly findByUsername = vi.fn<IUserRepository['findByUsername']>();
  private readonly save = vi.fn<IUserRepository['save']>();
  private readonly hash = vi.fn<IPasswordHasher['hash']>();
  private readonly compare = vi.fn<IPasswordHasher['compare']>();
  private readonly sign = vi.fn<ITokenService['sign']>();
  private readonly userRepository: IUserRepository = {
    findById: vi.fn<IUserRepository['findById']>().mockResolvedValue(null),
    findByUsername: (username) => this.findByUsername(username),
    save: (user) => this.save(user),
  };
  private readonly passwordHasher: IPasswordHasher = {
    hash: (password) => this.hash(password),
    compare: (password, passwordHash) => this.compare(password, passwordHash),
  };
  private readonly tokenService: ITokenService = {
    sign: (principal) => this.sign(principal),
    verify: vi.fn<ITokenService['verify']>(),
  };
  private actualResult: AuthResult | undefined;
  private actualError: unknown;

  givenRegistrationCanSucceed(): this {
    this.findByUsername.mockResolvedValue(null);
    this.hash.mockResolvedValue('$2b$10$hashed-password');
    this.save.mockImplementation(async (user) => user);
    this.sign.mockReturnValue('signed-jwt');
    return this;
  }

  givenUsernameAlreadyExists(): this {
    this.findByUsername.mockResolvedValue(UserMother.player());
    return this;
  }

  givenLoginCanSucceed(): this {
    this.findByUsername.mockResolvedValue(UserMother.player());
    this.compare.mockResolvedValue(true);
    this.sign.mockReturnValue('signed-jwt');
    return this;
  }

  givenUsernameDoesNotExist(): this {
    this.findByUsername.mockResolvedValue(null);
    return this;
  }

  givenPasswordDoesNotMatch(): this {
    this.findByUsername.mockResolvedValue(UserMother.player());
    this.compare.mockResolvedValue(false);
    return this;
  }

  buildRegisterUseCase(): RegisterUserUseCase {
    return new RegisterUserUseCase(this.userRepository, this.passwordHasher, this.tokenService);
  }

  buildLoginUseCase(): LoginUseCase {
    return new LoginUseCase(this.userRepository, this.passwordHasher, this.tokenService);
  }

  async whenRegistrationExecutes(command: RegisterCommand): Promise<this> {
    try {
      this.actualResult = await this.buildRegisterUseCase().execute(command);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  async whenLoginExecutes(command: LoginCommand): Promise<this> {
    try {
      this.actualResult = await this.buildLoginUseCase().execute(command);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  thenReturnsAuthResult(username: string): this {
    expect(this.actualResult).toEqual({
      token: 'signed-jwt',
      user: { id: expect.any(String), username },
    });
    expect(this.actualResult?.user.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    return this;
  }

  thenPasswordWasHashed(): this {
    expect(this.hash).toHaveBeenCalledWith('Password_123');
    return this;
  }

  thenTokenWasSigned(): this {
    expect(this.sign).toHaveBeenCalledWith({
      userId: expect.any(String),
      role: 'player',
    });
    return this;
  }

  thenUsernameTakenWasRaised(): this {
    expect(this.actualError).toBeInstanceOf(UsernameTakenError);
    expect((this.actualError as Error).message).toBe('The username is already taken.');
    return this;
  }

  thenInvalidCredentialsWereRaised(): this {
    expect(this.actualError).toBeInstanceOf(InvalidCredentialsError);
    expect((this.actualError as Error).message).toBe('Wrong username or password.');
    return this;
  }

  thenValidationDetailsAre(...fields: string[]): this {
    expect(this.actualError).toBeInstanceOf(ValidationError);
    expect((this.actualError as ValidationError).details?.map(({ field }) => field)).toEqual(fields);
    return this;
  }

  thenPasswordWasCompared(): this {
    expect(this.compare).toHaveBeenCalledWith('Password_123', '$2b$10$fake-hash');
    return this;
  }
}
