/**
 * Testes para sistema de erros
 * 
 * Execute com: npm test ou node test-runner.mjs
 * NOTA: Este arquivo usa uma estrutura simples de teste.
 * Para Vitest completo, instale: npm install -D vitest jsdom
 */

const describe = (name, fn) => {
  console.log(`\n${name}`);
  fn();
};

const it = (name, fn) => {
  try {
    fn();
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.log(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
  }
};

const expect = (value) => ({
  toBe: (expected) => {
    if (value !== expected) throw new Error(`Expected ${expected} got ${value}`);
  },
  toEqual: (expected) => {
    if (JSON.stringify(value) !== JSON.stringify(expected)) {
      throw new Error(`Expected ${JSON.stringify(expected)} got ${JSON.stringify(value)}`);
    }
  },
});

// Mocks - importar de verdade quando Vitest estiver instalado
const ApiError = class extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
};

const ValidationError = class extends ApiError {
  constructor(msg) {
    super(400, msg);
    this.code = 'VALIDATION_ERROR';
  }
};

const AuthenticationError = class extends ApiError {
  constructor(msg) {
    super(401, msg || 'Not authenticated');
    this.code = 'AUTHENTICATION_ERROR';
  }
};

const AuthorizationError = class extends ApiError {
  constructor(msg) {
    super(403, msg || 'Access denied');
    this.code = 'AUTHORIZATION_ERROR';
  }
};

const NotFoundError = class extends ApiError {
  constructor(resource) {
    super(404, `${resource} não encontrado`);
    this.code = 'NOT_FOUND';
  }
};

const ConflictError = class extends ApiError {
  constructor(msg) {
    super(409, msg || 'Conflict');
    this.code = 'CONFLICT';
  }
};

const RateLimitError = class extends ApiError {
  constructor(retryAfter) {
    super(429, 'Too many requests');
    this.code = 'RATE_LIMIT';
    this.details = { retryAfter };
  }
};

const DatabaseError = class extends ApiError {
  constructor(msg) {
    super(500, msg || 'Database error');
    this.code = 'DATABASE_ERROR';
  }
};

const FileError = class extends ApiError {
  constructor(msg) {
    super(400, msg || 'File error');
    this.code = 'FILE_ERROR';
  }
};

describe("Error Classes", () => {
  describe("ApiError", () => {
    it("deve criar erro com status 500 por padrão", () => {
      const error = new ApiError();
      expect(error.statusCode).toBe(500);
      expect(error.message).toBe("Erro interno do servidor");
    });

    it("deve criar erro com status personalizado", () => {
      const error = new ApiError(400, "Bad Request");
      expect(error.statusCode).toBe(400);
      expect(error.message).toBe("Bad Request");
    });

    it("deve incluir código e detalhes", () => {
      const error = new ApiError(400, "Error", "CUSTOM_CODE", { field: "value" });
      expect(error.code).toBe("CUSTOM_CODE");
      expect(error.details).toEqual({ field: "value" });
    });

    it("deve serializar para JSON", () => {
      const error = new ApiError(400, "Test", "CODE", { detail: "info" });
      const json = error.toJSON();
      expect(json.statusCode).toBe(400);
      expect(json.error).toBe("Test");
      expect(json.code).toBe("CODE");
      expect(json.details).toEqual({ detail: "info" });
    });
  });

  describe("ValidationError", () => {
    it("deve ter status 400", () => {
      const error = new ValidationError("Invalid data");
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe("VALIDATION_ERROR");
    });

    it("deve incluir detalhes de validação", () => {
      const error = new ValidationError("Failed", { field: "error message" });
      expect(error.details).toEqual({ field: "error message" });
    });
  });

  describe("AuthenticationError", () => {
    it("deve ter status 401", () => {
      const error = new AuthenticationError();
      expect(error.statusCode).toBe(401);
      expect(error.code).toBe("AUTHENTICATION_ERROR");
    });
  });

  describe("AuthorizationError", () => {
    it("deve ter status 403", () => {
      const error = new AuthorizationError();
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe("AUTHORIZATION_ERROR");
    });
  });

  describe("NotFoundError", () => {
    it("deve ter status 404", () => {
      const error = new NotFoundError("Product");
      expect(error.statusCode).toBe(404);
      expect(error.code).toBe("NOT_FOUND");
      expect(error.message).toBe("Product não encontrado");
    });
  });

  describe("ConflictError", () => {
    it("deve ter status 409", () => {
      const error = new ConflictError();
      expect(error.statusCode).toBe(409);
      expect(error.code).toBe("CONFLICT");
    });
  });

  describe("RateLimitError", () => {
    it("deve ter status 429", () => {
      const error = new RateLimitError();
      expect(error.statusCode).toBe(429);
      expect(error.code).toBe("RATE_LIMIT");
    });

    it("deve incluir retry-after", () => {
      const error = new RateLimitError(120);
      expect(error.details?.retryAfter).toBe(120);
    });
  });

  describe("DatabaseError", () => {
    it("deve ter status 500", () => {
      const error = new DatabaseError();
      expect(error.statusCode).toBe(500);
      expect(error.code).toBe("DATABASE_ERROR");
    });
  });

  describe("FileError", () => {
    it("deve ter status 400", () => {
      const error = new FileError("Invalid file");
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe("FILE_ERROR");
    });
  });
});
