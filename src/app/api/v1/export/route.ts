import { getServices } from '@/server/container';
import { parseApiRequest, parseExportParams } from '@/server/http/parse-request';
import { fileResponse, withErrorHandling } from '@/server/http/responses';

export const GET = withErrorHandling(async (request) => {
  const { tab, format } = parseExportParams(request);
  const { filters } = parseApiRequest(request);
  const file = await getServices().export.export(filters, tab, format);
  return fileResponse(file);
});
