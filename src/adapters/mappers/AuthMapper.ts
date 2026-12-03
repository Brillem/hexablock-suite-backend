import type { AuthResult } from '../../application/use-cases/AuthResult.js';
import type { LoginCommand } from '../../application/use-cases/LoginCommand.js';
import type { RegisterCommand } from '../../application/use-cases/RegisterCommand.js';
import type { AuthResponseDto } from '../dtos/AuthResponseDto.js';
import type { CredentialsDto } from '../dtos/CredentialsDto.js';

export class AuthMapper {
  static toRegisterCommand(dto: CredentialsDto): RegisterCommand {
    return { username: dto.username, password: dto.password };
  }

  static toLoginCommand(dto: CredentialsDto): LoginCommand {
    return { username: dto.username, password: dto.password };
  }

  static toResponse(result: AuthResult): AuthResponseDto {
    return { token: result.token, user: result.user };
  }
}
