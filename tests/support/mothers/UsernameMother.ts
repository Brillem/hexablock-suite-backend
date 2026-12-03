import { Username } from '../../../src/domain/auth/Username.js';

export class UsernameMother {
  static valid(): Username {
    return Username.create('Player_42');
  }
}
