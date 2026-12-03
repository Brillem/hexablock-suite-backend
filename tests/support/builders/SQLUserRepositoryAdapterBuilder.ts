import { expect } from 'vitest';
import { SQLUserRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLUserRepositoryAdapter.js';
import type { User } from '../../../src/domain/auth/User.js';
import type { Username } from '../../../src/domain/auth/Username.js';
import { FakeSQLDatabaseClient } from '../fakes/FakeSQLDatabaseClient.js';
import { UserMother } from '../mothers/UserMother.js';

export class SQLUserRepositoryAdapterBuilder {
  private readonly databaseClient = new FakeSQLDatabaseClient();
  private actualUser: User | null | undefined;
  private actualError: unknown;

  givenUserRows(...rows: Array<{
    id: string;
    username: string;
    password_hash: string;
    role: 'player' | 'admin';
    created_at: Date | string;
  }>): this {
    this.databaseClient.givenQueryReturns(rows);
    return this;
  }

  givenDatabaseRejects(error: unknown): this {
    this.databaseClient.givenQueryRejects(error);
    return this;
  }

  givenSaveReturnsUser(): this {
    const user = UserMother.player();
    return this.givenUserRows({
      id: user.getId(),
      username: user.getUsername().getValue(),
      password_hash: user.getPasswordHash(),
      role: user.getRole(),
      created_at: new Date('2026-01-02T03:04:05.000Z'),
    });
  }

  buildRepository(): SQLUserRepositoryAdapter {
    return new SQLUserRepositoryAdapter(this.databaseClient);
  }

  async whenUserIsFoundById(id: string): Promise<this> {
    try {
      this.actualUser = await this.buildRepository().findById(id);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  async whenUserIsFoundByUsername(username: Username): Promise<this> {
    try {
      this.actualUser = await this.buildRepository().findByUsername(username);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  async whenUserIsSaved(): Promise<this> {
    try {
      this.actualUser = await this.buildRepository().save(UserMother.player());
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  thenUserMatchesMother(): this {
    expect(this.actualUser?.getId()).toBe(UserMother.player().getId());
    expect(this.actualUser?.getPasswordHash()).toBe(UserMother.player().getPasswordHash());
    expect(this.actualUser?.getRole()).toBe('player');
    expect(this.actualUser?.getUsername().getValue()).toBe('Player_42');
    return this;
  }

  thenUserIsNull(): this {
    expect(this.actualUser).toBeNull();
    return this;
  }

  thenUsernameQueryUses(username: Username): this {
    expect(this.databaseClient.queries[0]?.params).toEqual([username.getValue()]);
    return this;
  }

  thenUserInsertWasParameterized(): this {
    expect(this.databaseClient.queries[0]?.sql).toContain('INSERT INTO users');
    expect(this.databaseClient.queries[0]?.params).toEqual([
      UserMother.player().getId(),
      'Player_42',
      '$2b$10$fake-hash',
      'player',
    ]);
    return this;
  }

  thenUsernameTakenWasRaised(): this {
    expect(this.actualError).toMatchObject({
      code: 'USERNAME_TAKEN',
      message: 'The username is already taken.',
    });
    return this;
  }

  thenSaveFailureWasRaised(): this {
    expect(this.actualError).toBeInstanceOf(Error);
    expect((this.actualError as Error).message).toBe(
      'The database did not return the saved user.',
    );
    return this;
  }
}
