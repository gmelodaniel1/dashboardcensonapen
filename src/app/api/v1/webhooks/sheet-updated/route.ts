import { getServices } from '@/server/container';
import { requireWebhookSecret } from '@/server/http/admin-auth';
import { json, withErrorHandling } from '@/server/http/responses';

// Chamado pelo Apps Script quando a planilha é editada (scripts/apps-script/onChange.gs).
// O corpo da requisição não é lido: só o segredo importa.
export const POST = withErrorHandling(async (request) => {
  requireWebhookSecret(request);
  return json(await getServices().freshness.handleSheetUpdated());
});
