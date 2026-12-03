import { User } from '../../../src/domain/auth/User.js';
import { Username } from '../../../src/domain/auth/Username.js';

export class UserMother {
  static player(overrides: {
    id?: string;
    username?: string;
    passwordHash?: string;
  } = {}): User {
    return new User(
      overrides.id ?? 'e87e3da7-2509-42b8-82d0-28e5ca4a7b3b',
      Username.create(overrides.username ?? 'Player_42'),
      overrides.passwordHash ?? '$2b$10$fake-hash',
      'player',
      new Date('2026-01-02T03:04:05.000Z'),
    );
  }
}
