import 'server-only';

import type { ZodType } from 'zod';

import { RepositoryError } from '@/server/repositories/INapenDataRepository';

export type ApiErrorCode =
  'NOT_FOUND' | 'BAD_REQUEST' | 'UNAUTHORIZED' | 'UNAVAILABLE' | 'INTERNAL';

/** Erro de requisição conhecido: vira a resposta HTTP correspondente em `withErrorHandling`. */
export class HttpError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

/** Toda resposta da API é `no-store` (SPEC §12.2): o cache fica no snapshot, não no HTTP. */
function withNoStore(init: ResponseInit = {}): ResponseInit {
  const headers = new Headers(init.headers);
  headers.set('Cache-Control', 'no-store');
  return { ...init, headers };
}

export function json(data: unknown, init: ResponseInit = {}): Response {
  return Response.json(data, withNoStore(init));
}

/**
 * Como `json`, mas valida a saída contra o schema do DTO fora de produção (SPEC §9):
 * um DTO malformado vira erro 500 nos testes e em desenvolvimento, não um bug silencioso.
 */
export function jsonDto<T>(schema: ZodType<T>, data: T, init: ResponseInit = {}): Response {
  if (process.env.NODE_ENV !== 'production') schema.parse(data);
  return json(data, init);
}

/** Resposta de erro no formato `{ error: { code, message } }`. */
export function apiError(code: ApiErrorCode, message: string, status: number): Response {
  return json({ error: { code, message } }, { status });
}

/** Resposta de arquivo para download (export). */
export function fileResponse(file: {
  filename: string;
  contentType: string;
  body: string;
}): Response {
  return new Response(file.body, {
    status: 200,
    headers: {
      'Content-Type': file.contentType,
      'Content-Disposition': `attachment; filename="${file.filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}

type Handler = (request: Request) => Promise<Response>;
type HandlerWithContext<C> = (request: Request, context: C) => Promise<Response>;

/**
 * Traduz exceções em respostas (SPEC §12.2):
 * `HttpError` → o status dela · `RepositoryError` → 503 · qualquer outra → 500 com mensagem
 * GENÉRICA (o detalhe só vai para o log do servidor, com a rota e a query).
 */
export function withErrorHandling(handler: Handler): Handler;
export function withErrorHandling<C>(handler: HandlerWithContext<C>): HandlerWithContext<C>;
export function withErrorHandling<C>(handler: HandlerWithContext<C>): HandlerWithContext<C> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof HttpError) return apiError(error.code, error.message, error.status);
      const { pathname, search } = new URL(request.url);
      console.error(`[api] ${request.method} ${pathname}${search}`, error);
      if (error instanceof RepositoryError) {
        return apiError('UNAVAILABLE', 'Fonte de dados temporariamente indisponível.', 503);
      }
      return apiError('INTERNAL', 'Erro interno do servidor.', 500);
    }
  };
}
