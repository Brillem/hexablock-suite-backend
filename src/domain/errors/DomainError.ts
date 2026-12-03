export interface DomainErrorDetail {
  field: string;
  message: string;
}

export abstract class DomainError extends Error {
  protected constructor(
    public readonly code: string,
    message: string,
    public readonly details?: DomainErrorDetail[],
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = new.target.name;
  }
}
