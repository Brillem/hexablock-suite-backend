import type { UserRole } from '../shared/UserRole.js';
import type { Username } from './Username.js';

export class User {
  constructor(
    private readonly id: string,
    private readonly username: Username,
    private readonly passwordHash: string,
    private readonly role: UserRole,
    private readonly createdAt: Date,
  ) {
    void this.createdAt;
  }

  getId(): string {
    return this.id;
  }

  getUsername(): Username {
    return this.username;
  }

  getPasswordHash(): string {
    return this.passwordHash;
  }

  getRole(): UserRole {
    return this.role;
  }

  isAdmin(): boolean {
    return this.role === 'admin';
  }

}
