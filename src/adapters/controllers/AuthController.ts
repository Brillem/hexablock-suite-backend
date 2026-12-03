import type { ICommandService } from '../../application/ports/ICommandService.js';
import type { AuthResult } from '../../application/use-cases/AuthResult.js';
import type { LoginCommand } from '../../application/use-cases/LoginCommand.js';
import type { RegisterCommand } from '../../application/use-cases/RegisterCommand.js';
import type { AuthResponseDto } from '../dtos/AuthResponseDto.js';
import type { CredentialsDto } from '../dtos/CredentialsDto.js';
import { AuthMapper } from '../mappers/AuthMapper.js';

export class AuthController {
  constructor(
    private readonly registerService: ICommandService<RegisterCommand, AuthResult>,
    private readonly loginService: ICommandService<LoginCommand, AuthResult>,
  ) {}

  async register(dto: CredentialsDto): Promise<AuthResponseDto> {
    return AuthMapper.toResponse(await this.registerService.execute(AuthMapper.toRegisterCommand(dto)));
  }

  async login(dto: CredentialsDto): Promise<AuthResponseDto> {
    return AuthMapper.toResponse(await this.loginService.execute(AuthMapper.toLoginCommand(dto)));
  }
}
