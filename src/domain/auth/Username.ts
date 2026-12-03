import { ValidationError } from '../errors/ValidationError.js';

export class Username {
  private constructor(private readonly value: string) {}

  static create(raw: string): Username {
    const details: { field: string; message: string }[] = [];
    if (raw.length < 3 || raw.length > 20) {
      details.push({ field: 'username', message: 'Must be between 3 and 20 characters.' });
    }
    if (!/^[A-Za-z0-9_]+$/.test(raw)) {
      details.push({
        field: 'username',
        message: 'May contain only letters, numbers, and underscores.',
      });
    }
    if (details.length > 0) {
      throw new ValidationError('The request is not valid.', details);
    }
    return new Username(raw);
  }

  getValue(): string {
    return this.value;
  }

  equals(other: Username): boolean {
    return this.value === other.value;
  }
}
