export interface ApiErrorDTO {
  traceId?: string;
  timeStamp?: string;
  statusCode?: number;
  error?: string;
  message?: string;
  path?: string;
}

export interface ParsedFieldError {
  field: string;
  message: string;
}

export class ApiClientError extends Error {
  readonly statusCode: number;
  readonly error?: string;
  readonly traceId?: string;
  readonly path?: string;
  readonly timeStamp?: string;
  readonly isNetworkError: boolean;

  constructor(params: {
    message: string;
    statusCode: number;
    error?: string;
    traceId?: string;
    path?: string;
    timeStamp?: string;
    isNetworkError?: boolean;
  }) {
    super(params.message);
    this.name = "ApiClientError";
    this.statusCode = params.statusCode;
    this.error = params.error;
    this.traceId = params.traceId;
    this.path = params.path;
    this.timeStamp = params.timeStamp;
    this.isNetworkError = params.isNetworkError ?? false;
  }
}

/**
 * GlobalExceptionHandler formats single validation errors as "field: constraint message".
 */
export function parseFieldValidationError(
  message: string | undefined
): ParsedFieldError | null {
  if (!message) return null;
  const separatorIndex = message.indexOf(":");
  if (separatorIndex <= 0) return null;

  const field = message.slice(0, separatorIndex).trim();
  const fieldMessage = message.slice(separatorIndex + 1).trim();

  if (!field || !fieldMessage || /\s/.test(field)) {
    return null;
  }

  return { field, message: fieldMessage };
}
