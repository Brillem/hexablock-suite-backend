import type { User } from '../../domain/auth/User.js';
import type { Username } from '../../domain/auth/Username.js';

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByUsername(username: Username): Promise<User | null>;
  save(user: User): Promise<User>;
}
