import { NextRequest } from "next/server";
import { writeFile, mkdir, stat } from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { auth } from "@/lib/auth";
import { logger, AuthenticationError, FileError } from "@/lib/errors";
import { errorResponse, successResponse } from "@/lib/api-response";
import { validateImageFile, generateUniqueFilename } from "@/lib/validation";

const MAX_FILE_SIZE_MB = 5;
const UPLOAD_DIR_NAME = "uploads";
const IS_VERCEL = !!process.env.VERCEL;

/**
 * POST /api/upload
 * Realiza upload de imagem para produto
 * Requer: autenticação de admin
 * Retorna: { url: string }
 */
export async function POST(req: NextRequest) {
  try {
    // Verificar autenticação
    const session = await auth();
    if (!session?.user) {
      const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
      logger.warn("Tentativa de upload sem autenticação", {
        ip,
      });
      throw new AuthenticationError("Você deve estar autenticado para fazer upload");
    }

    logger.info("Upload iniciado", { user: session.user.email, environment: IS_VERCEL ? "production" : "development" });

    // Obter arquivo do FormData
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      throw new FileError("Nenhum arquivo foi enviado", {
        receivedFields: Array.from(formData.keys()),
      });
    }

    // Validar arquivo
    validateImageFile(file, MAX_FILE_SIZE_MB);
    logger.debug("Arquivo validado:", {
      filename: file.name,
      size: file.size,
      type: file.type,
    });

    // Converter para buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Gerar nome seguro e único
    const filename = generateUniqueFilename(file.name);

    let url: string;

    if (IS_VERCEL) {
      // Usar Vercel Blob Storage em produção
      if (!process.env.BLOB_READ_WRITE_TOKEN) {
        throw new FileError("Serviço de armazenamento não configurado", {
          code: "STORAGE_NOT_CONFIGURED",
        });
      }

      const blobFileName = `${UPLOAD_DIR_NAME}/${filename}`;
      const blob = await put(blobFileName, buffer, {
        contentType: file.type,
        access: "public",
      });

      url = blob.url;
      logger.info("Arquivo salvo em Blob Storage", {
        filename,
        url,
        size: buffer.length,
      });
    } else {
      // Usar filesystem localmente (desenvolvimento)
      const uploadDir = path.join(process.cwd(), "public", UPLOAD_DIR_NAME);

      // Criar diretório se não existir
      try {
        await stat(uploadDir);
      } catch {
        await mkdir(uploadDir, { recursive: true });
        logger.info("Diretório de upload criado:", { path: uploadDir });
      }

      // Salvar arquivo
      const filepath = path.join(uploadDir, filename);
      await writeFile(filepath, buffer);

      url = `/${UPLOAD_DIR_NAME}/${filename}`;
      logger.info("Arquivo salvo no filesystem local", {
        filename,
        url,
        size: buffer.length,
      });
    }

    return successResponse({ url }, 201);
  } catch (error) {
    if (error instanceof AuthenticationError || error instanceof FileError) {
      return errorResponse(error);
    }

    if (error instanceof Error) {
      logger.error("Erro durante upload:", {
        message: error.message,
        name: error.name,
      });

      // Tratamento específico para erros de filesystem
      if (!IS_VERCEL) {
        const nodeError = error as NodeJS.ErrnoException;
        if (nodeError.code === "ENOSPC") {
          return errorResponse(
            new FileError("Espaço em disco insuficiente", {
              code: "DISK_FULL",
            }),
            507
          );
        }

        if (nodeError.code === "EACCES") {
          return errorResponse(
            new FileError("Permissão negada ao salvar arquivo", {
              code: "PERMISSION_DENIED",
            }),
            403
          );
        }
      }

      return errorResponse(error, 500);
    }

    return errorResponse("Erro desconhecido durante upload", 500);
  }
}
