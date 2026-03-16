/**
 * Sistema profissional de tratamento de erros
 * Fornece classes de erro tipadas e utilidades para consistência
 */

export class ApiError extends Error {
  constructor(
    public statusCode: number = 500,
    message: string = "Erro interno do servidor",
    public code?: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "ApiError";
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  toJSON() {
    return {
      error: this.message,
      code: this.code,
      statusCode: this.statusCode,
      ...(this.details && { details: this.details }),
    };
  }
}

export class ValidationError extends ApiError {
  constructor(
    message: string = "Validação falhou",
    details?: Record<string, unknown>
  ) {
    super(400, message, "VALIDATION_ERROR", details);
    this.name = "ValidationError";
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

export class AuthenticationError extends ApiError {
  constructor(message: string = "Não autorizado") {
    super(401, message, "AUTHENTICATION_ERROR");
    this.name = "AuthenticationError";
    Object.setPrototypeOf(this, AuthenticationError.prototype);
  }
}

export class AuthorizationError extends ApiError {
  constructor(message: string = "Acesso negado") {
    super(403, message, "AUTHORIZATION_ERROR");
    this.name = "AuthorizationError";
    Object.setPrototypeOf(this, AuthorizationError.prototype);
  }
}

export class NotFoundError extends ApiError {
  constructor(resource: string = "Recurso") {
    super(404, `${resource} não encontrado`, "NOT_FOUND");
    this.name = "NotFoundError";
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

export class ConflictError extends ApiError {
  constructor(message: string = "Recurso já existe") {
    super(409, message, "CONFLICT");
    this.name = "ConflictError";
    Object.setPrototypeOf(this, ConflictError.prototype);
  }
}

export class RateLimitError extends ApiError {
  constructor(retryAfter: number = 60) {
    super(
      429,
      "Muitas requisições. Tente novamente mais tarde.",
      "RATE_LIMIT"
    );
    this.details = { retryAfter };
    this.name = "RateLimitError";
    Object.setPrototypeOf(this, RateLimitError.prototype);
  }
}

export class DatabaseError extends ApiError {
  constructor(
    message: string = "Erro de banco de dados",
    originalError?: unknown
  ) {
    const details =
      process.env.NODE_ENV === "development" && originalError instanceof Error
        ? { originalMessage: originalError.message }
        : undefined;

    super(500, message, "DATABASE_ERROR", details);
    this.name = "DatabaseError";
    Object.setPrototypeOf(this, DatabaseError.prototype);
  }
}

export class FileError extends ApiError {
  constructor(message: string = "Erro ao processar arquivo", details?: Record<string, unknown>) {
    super(400, message, "FILE_ERROR", details);
    this.name = "FileError";
    Object.setPrototypeOf(this, FileError.prototype);
  }
}

/**
 * Logger simples para desenvolvimento e produção
 */
export const logger = {
  error: (message: string, context?: Record<string, unknown>) => {
    console.error(`[ERROR] ${new Date().toISOString()} ${message}`, context || "");
  },
  warn: (message: string, context?: Record<string, unknown>) => {
    console.warn(`[WARN] ${new Date().toISOString()} ${message}`, context || "");
  },
  info: (message: string, context?: Record<string, unknown>) => {
    console.log(`[INFO] ${new Date().toISOString()} ${message}`, context || "");
  },
  debug: (message: string, context?: Record<string, unknown>) => {
    if (process.env.DEBUG === "true" || process.env.NODE_ENV === "development") {
      console.log(`[DEBUG] ${new Date().toISOString()} ${message}`, context || "");
    }
  },
};
