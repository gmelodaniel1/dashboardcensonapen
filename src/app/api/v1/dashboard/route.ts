import { DashboardViewDTO } from '@/domain/schemas/dtos';
import { getServices } from '@/server/container';
import { parseApiRequest } from '@/server/http/parse-request';
import { jsonDto, withErrorHandling } from '@/server/http/responses';

export const GET = withErrorHandling(async (request) => {
  const { filters } = parseApiRequest(request);
  const view = await getServices().dashboard.getDashboard(filters);
  return jsonDto(DashboardViewDTO, view);
});
