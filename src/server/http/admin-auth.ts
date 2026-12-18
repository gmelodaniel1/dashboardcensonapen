import 'server-only';

import { HttpError } from './responses';
import { secretsMatch } from './secrets';

/**
 * Protege as rotas administrativas (SPEC §12.2, G14):
 * - `NAPEN_ADMIN_TOKEN` não configurado → 404 (a rota "não existe");
 * - sem `Authorization: Bearer <token>` ou com token errado → 401;
 * - token certo → segue.
 */
export function requireAdmin(
  request: Request,
  env: Readonly<Record<string, string | undefined>> = process.env,
): void {
  const expected = env.NAPEN_ADMIN_TOKEN?.trim();
  if (expected === undefined || expected === '') {
    throw new HttpError('NOT_FOUND', 'Recurso não encontrado.', 404);
  }

  const header = request.headers.get('authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!secretsMatch(match?.[1] ?? '', expected)) {
    throw new HttpError('UNAUTHORIZED', 'Token ausente ou inválido.', 401);
  }
}

export const WEBHOOK_SECRET_HEADER = 'x-napen-webhook-secret';

/**
 * Valida o segredo do webhook da planilha (SPEC §12.2, G12). Ausente, errado ou não configurado
 * → 401. O corpo da requisição nunca é lido.
 */
export function requireWebhookSecret(
  request: Request,
  env: Readonly<Record<string, string | undefined>> = process.env,
): void {
  const expected = env.NAPEN_WEBHOOK_SECRET?.trim() ?? '';
  const given = request.headers.get(WEBHOOK_SECRET_HEADER)?.trim() ?? '';
  if (expected === '' || given === '' || !secretsMatch(given, expected)) {
    throw new HttpError('UNAUTHORIZED', 'Segredo ausente ou inválido.', 401);
  }
}
