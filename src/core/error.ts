export interface AppErrorDto {
  code: string;
  message: string;
}

export class DmError extends Error {
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'DmError';
    this.code = code;
  }
}
