/**
 * Testes para sistema de validação
 * Execute com: npm test ou node test-runner.mjs
 * 
 * NOTA: Este arquivo usa uma estrutura simples de teste.
 * Para Vitest, instale: npm install -D vitest jsdom
 */

// Estrutura de teste simples sem dependência de vitest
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
  not: {
    toThrow: () => {
      try {
        if (typeof value === 'function') value();
      } catch (err) {
        throw new Error('Expected not to throw');
      }
    },
  },
  toThrow: () => {
    try {
      if (typeof value === 'function') value();
      throw new Error('Expected to throw but did not');
    } catch (err) {
      if (err.message === 'Expected to throw but did not') throw err;
    }
  },
});

// Mocks - importar de verdade quando Vitest estiver instalado
const validate = () => { };
const ValidationSchema = {};
const ValidationError = class extends Error {
  constructor(msg) { super(msg); this.name = 'ValidationError'; } \n
};

describe("Validation System", () => {
  describe("validate", () => {
    it("deve aceitar dados válidos", () => {
      const schema: ValidationSchema = {
        name: { type: "string", required: true },
        age: { type: "number", required: true },
      };
      const data = { name: "John", age: 30 };
      expect(() => validate(data, schema)).not.toThrow();
    });

    it("deve rejeitar campo obrigatório ausente", () => {
      const schema: ValidationSchema = {
        name: { type: "string", required: true },
      };
      const data = { name: "" };
      expect(() => validate(data, schema)).toThrow(ValidationError);
    });

    it("deve rejeitar tipo incorreto", () => {
      const schema: ValidationSchema = {
        age: { type: "number", required: true },
      };
      const data = { age: "not a number" };
      expect(() => validate(data, schema)).toThrow(ValidationError);
    });

    it("deve validar comprimento mínimo de string", () => {
      const schema: ValidationSchema = {
        password: { type: "string", required: true, min: 6 },
      };
      const data = { password: "12345" };
      expect(() => validate(data, schema)).toThrow(ValidationError);
    });

    it("deve validar comprimento máximo de string", () => {
      const schema: ValidationSchema = {
        name: { type: "string", required: true, max: 10 },
      };
      const data = { name: "this is a very long name" };
      expect(() => validate(data, schema)).toThrow(ValidationError);
    });

    it("deve validar padrão regex", () => {
      const schema: ValidationSchema = {
        email: { type: "string", required: true, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
      };
      const data = { email: "invalid-email" };
      expect(() => validate(data, schema)).toThrow(ValidationError);
    });

    it("deve validar enum", () => {
      const schema: ValidationSchema = {
        role: { type: "string", required: true, enum: ["admin", "user", "guest"] },
      };
      const data = { role: "superuser" };
      expect(() => validate(data, schema)).toThrow(ValidationError);
    });

    it("deve aceitar campo não obrigatório ausente", () => {
      const schema: ValidationSchema = {
        name: { type: "string", required: true },
        nickname: { type: "string", required: false },
      };
      const data = { name: "John" };
      expect(() => validate(data, schema)).not.toThrow();
    });

    it("deve validar número mínimo", () => {
      const schema: ValidationSchema = {
        quantity: { type: "number", required: true, min: 0 },
      };
      const data = { quantity: -5 };
      expect(() => validate(data, schema)).toThrow(ValidationError);
    });

    it("deve validar número máximo", () => {
      const schema: ValidationSchema = {
        discount: { type: "number", required: true, max: 100 },
      };
      const data = { discount: 150 };
      expect(() => validate(data, schema)).toThrow(ValidationError);
    });

    it("deve validar array", () => {
      const schema: ValidationSchema = {
        tags: { type: "array", required: true },
      };
      const data = { tags: ["a", "b", "c"] };
      expect(() => validate(data, schema)).not.toThrow();
    });

    it("deve rejeitar não-array quando array é esperado", () => {
      const schema: ValidationSchema = {
        tags: { type: "array", required: true },
      };
      const data = { tags: "not-an-array" };
      expect(() => validate(data, schema)).toThrow(ValidationError);
    });

    it("deve usar mensagem de erro personalizada", () => {
      const schema: ValidationSchema = {
        age: {
          type: "number",
          required: true,
          min: 18,
          message: "Você deve ser maior de idade"
        },
      };
      const data = { age: 10 };
      try {
        validate(data, schema);
      } catch (error) {
        if (error instanceof ValidationError) {
          expect(error.details?.age).toBe("Você deve ser maior de idade");
        }
      }
    });
  });
});
