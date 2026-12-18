import { getServices } from '@/server/container';
import { requireAdmin } from '@/server/http/admin-auth';
import { json, withErrorHandling } from '@/server/http/responses';

// Relatório dos problemas encontrados na planilha. Só existe com NAPEN_ADMIN_TOKEN configurado.
export const GET = withErrorHandling(async (request) => {
  requireAdmin(request);
  return json(await getServices().admin.getDataIssues());
});
