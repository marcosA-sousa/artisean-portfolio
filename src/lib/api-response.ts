/**
 * Utilitários para resposta HTTP padrão
 */
import { NextResponse } from "next/server";
import { ApiError, logger } from "./errors";

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code?: string;
    details?: Record<string, unknown>;
  };
  timestamp: string;
}

/**
 * Cria resposta de sucesso
 */
export function successResponse<T>(
  data: T,
  statusCode: number = 200
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
      timestamp: new Date().toISOString(),
    },
    { status: statusCode }
  );
}

/**
 * Cria resposta de erro
 */
export function errorResponse(
  error: Error | ApiError | string,
  statusCode?: number
): NextResponse<ApiResponse> {
  let status = statusCode || 500;
  let message = "Erro interno do servidor";
  let code: string | undefined;
  let details: Record<string, unknown> | undefined;

  if (error instanceof ApiError) {
    status = error.statusCode;
    message = error.message;
    code = error.code;
    details = error.details;
  } else if (error instanceof Error) {
    message = error.message;
  } else if (typeof error === "string") {
    message = error;
  }

  // Log do erro
  logger.error(`API Error [${status}]: ${message}`, {
    code,
    details,
    stack:
      process.env.NODE_ENV === "development"
        ? error instanceof Error
          ? error.stack
          : undefined
        : undefined,
  });

  return NextResponse.json(
    {
      success: false,
      error: {
        message,
        code,
        ...(details && { details }),
      },
      timestamp: new Date().toISOString(),
    },
    { status }
  );
}

/**
 * Wrapper para rotas Next.js com tratamento de erro automático
 */
export function withErrorHandling<
  T extends (...args: unknown[]) => Promise<NextResponse>
>(handler: T): T {
  return (async (...args: unknown[]) => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof ApiError) {
        return errorResponse(error);
      }
      if (error instanceof Error) {
        // Prisma errors
        if (error.name === "PrismaClientKnownRequestError") {
          return errorResponse(
            new ApiError(
              400,
              "Erro ao acessar banco de dados",
              "DATABASE_ERROR"
            )
          );
        }
        return errorResponse(error);
      }
      return errorResponse("Erro desconhecido", 500);
    }
  }) as T;
}

/**
 * Cria texto de mensagem estruturado para logs
 */
export function formatLogMessage(
  action: string,
  details: Record<string, unknown>
): string {
  return `[${action}] ${JSON.stringify(details)}`;
}
