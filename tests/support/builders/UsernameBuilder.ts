import { expect } from 'vitest';
import { Username } from '../../../src/domain/auth/Username.js';
import { ValidationError } from '../../../src/domain/errors/ValidationError.js';
import { UsernameMother } from '../mothers/UsernameMother.js';

export class UsernameBuilder {
  private actualUsername: Username | undefined;
  private actualError: unknown;

  whenUsernameIsCreated(raw: string): this {
    try {
      this.actualUsername = Username.create(raw);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  thenUsernameHasValue(value: string): this {
    expect(this.actualUsername?.getValue()).toBe(value);
    return this;
  }

  thenUsernameEqualsMother(): this {
    expect(this.actualUsername?.equals(UsernameMother.valid())).toBe(true);
    return this;
  }

  thenValidationDetailsAre(...fields: string[]): this {
    expect(this.actualError).toBeInstanceOf(ValidationError);
    expect((this.actualError as ValidationError).details?.map(({ field }) => field)).toEqual(fields);
    return this;
  }
}
