import type { IUserRepository } from '../../../application/ports/IUserRepository.js';
import { User } from '../../../domain/auth/User.js';
import { Username } from '../../../domain/auth/Username.js';
import { UsernameTakenError } from '../../../domain/errors/UsernameTakenError.js';
import type { UserRole } from '../../../domain/shared/UserRole.js';
import type { ISQLDatabaseClient } from './ISQLDatabaseClient.js';

interface UserRow {
  id: string;
  username: string;
  password_hash: string;
  role: UserRole;
  created_at: Date | string;
}

export class SQLUserRepositoryAdapter implements IUserRepository {
  constructor(private readonly db: ISQLDatabaseClient) {}

  async findById(id: string): Promise<User | null> {
    const rows = await this.db.query<UserRow>(
      `SELECT id, username, password_hash, role, created_at
       FROM users WHERE id = $1`,
      [id],
    );
    return rows[0] ? this.mapUser(rows[0]) : null;
  }

  async findByUsername(username: Username): Promise<User | null> {
    const rows = await this.db.query<UserRow>(
      `SELECT id, username, password_hash, role, created_at
       FROM users WHERE username = $1`,
      [username.getValue()],
    );
    return rows[0] ? this.mapUser(rows[0]) : null;
  }

  async save(user: User): Promise<User> {
    try {
      const rows = await this.db.query<UserRow>(
        `INSERT INTO users (id, username, password_hash, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id, username, password_hash, role, created_at`,
        [
          user.getId(),
          user.getUsername().getValue(),
          user.getPasswordHash(),
          user.getRole(),
        ],
      );
      const savedRow = rows[0];
      if (!savedRow) {
        throw new Error('The database did not return the saved user.');
      }
      return this.mapUser(savedRow);
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
        throw new UsernameTakenError('The username is already taken.');
      }
      throw error;
    }
  }

  private mapUser(row: UserRow): User {
    return new User(
      row.id,
      Username.create(row.username),
      row.password_hash,
      row.role,
      row.created_at instanceof Date ? row.created_at : new Date(row.created_at),
    );
  }
}
