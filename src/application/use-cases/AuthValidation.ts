import { ValidationError } from '../../domain/errors/ValidationError.js';

export function validatePassword(password: string): void {
  const details: { field: string; message: string }[] = [];
  const characterCount = Array.from(password).length;
  if (characterCount < 8 || characterCount > 72) {
    details.push({ field: 'password', message: 'Must be between 8 and 72 characters.' });
  }
  if (details.length > 0) {
    throw new ValidationError('The request is not valid.', details);
  }
}
