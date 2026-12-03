export interface AuthResult {
  readonly token: string;
  readonly user: {
    readonly id: string;
    readonly username: string;
  };
}
