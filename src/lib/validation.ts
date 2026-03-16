/**
 * Utilitários de validação para APIs
 */
import { ValidationError } from "./errors";

export type ValidationSchema = Record<string, ValidationRule>;

export type ValidationRule = {
  type: "string" | "number" | "boolean" | "file" | "array" | "object";
  required?: boolean;
  min?: number;
  max?: number;
  pattern?: RegExp;
  enum?: (string | number)[];
  custom?: (value: unknown) => boolean;
  message?: string;
};

/**
 * Valida dados contra um schema
 */
export function validate(
  data: Record<string, unknown>,
  schema: ValidationSchema
): Record<string, unknown> {
  const errors: Record<string, string> = {};

  for (const [key, rule] of Object.entries(schema)) {
    const value = data[key];

    // Check required
    if (rule.required && (value === undefined || value === null || value === "")) {
      errors[key] = rule.message || `${key} é obrigatório`;
      continue;
    }

    // Skip if not required and not provided
    if (!rule.required && (value === undefined || value === null)) {
      continue;
    }

    // Check type
    const actualType =
      value instanceof File
        ? "file"
        : Array.isArray(value)
          ? "array"
          : typeof value;

    if (actualType !== rule.type) {
      errors[key] =
        rule.message ||
        `${key} deve ser do tipo ${rule.type}, recebido ${actualType}`;
      continue;
    }

    // String validations
    if (rule.type === "string" && typeof value === "string") {
      if (rule.min !== undefined && value.length < rule.min) {
        errors[key] =
          rule.message || `${key} deve ter no mínimo ${rule.min} caracteres`;
      }
      if (rule.max !== undefined && value.length > rule.max) {
        errors[key] =
          rule.message || `${key} deve ter no máximo ${rule.max} caracteres`;
      }
      if (rule.pattern && !rule.pattern.test(value)) {
        errors[key] = rule.message || `${key} tem formato inválido`;
      }
      if (
        rule.enum &&
        !rule.enum.includes(value)
      ) {
        errors[key] =
          rule.message || `${key} deve ser um dos: ${rule.enum.join(", ")}`;
      }
    }

    // Number validations
    if (rule.type === "number" && typeof value === "number") {
      if (rule.min !== undefined && value < rule.min) {
        errors[key] =
          rule.message || `${key} deve ser no mínimo ${rule.min}`;
      }
      if (rule.max !== undefined && value > rule.max) {
        errors[key] =
          rule.message || `${key} deve ser no máximo ${rule.max}`;
      }
    }

    // File validations
    if (rule.type === "file" && value instanceof File) {
      if (rule.max !== undefined && value.size > rule.max) {
        const maxMB = rule.max / (1024 * 1024);
        errors[key] =
          rule.message ||
          `${key} deve ter no máximo ${maxMB.toFixed(1)}MB`;
      }
    }

    // Custom validation
    if (rule.custom && !rule.custom(value)) {
      errors[key] = rule.message || `${key} falhou na validação personalizada`;
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError("Validação falhou", errors);
  }

  return data;
}

/**
 * Valida arquivo de imagem
 */
export function validateImageFile(file: File, maxSizeMB: number = 5) {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  const maxSizeBytes = maxSizeMB * 1024 * 1024;

  if (!allowedTypes.includes(file.type)) {
    throw new ValidationError(`Tipo de arquivo não permitido: ${file.type}`, {
      allowedTypes,
      receivedType: file.type,
    });
  }

  if (file.size > maxSizeBytes) {
    throw new ValidationError(
      `Arquivo muito grande (máximo ${maxSizeMB}MB)`,
      {
        maxSize: maxSizeBytes,
        actualSize: file.size,
      }
    );
  }

  return true;
}

/**
 * Sanitiza nome de arquivo
 */
export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9.-]/g, "_")
    .replace(/\.{2,}/g, ".")
    .toLowerCase();
}

/**
 * Gera nome único para arquivo
 */
export function generateUniqueFilename(originalFilename: string): string {
  const ext = originalFilename.split(".").pop()?.toLowerCase() || "jpg";
  const safeName = sanitizeFilename(
    originalFilename.replace(new RegExp(`\\.${ext}$`), "")
  );
  const timestamp = Date.now();
  const random = Math.random().toString(36).slice(2, 8);
  return `${timestamp}-${random}-${safeName}.${ext}`;
}
