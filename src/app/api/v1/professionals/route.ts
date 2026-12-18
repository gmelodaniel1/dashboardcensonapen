import { Paginated, ProfessionalRowDTO } from '@/domain/schemas/dtos';
import { getServices } from '@/server/container';
import { parseApiRequest } from '@/server/http/parse-request';
import { jsonDto, withErrorHandling } from '@/server/http/responses';

export const GET = withErrorHandling(async (request) => {
  const { filters, directory } = parseApiRequest(request);
  const page = await getServices().directory.listProfessionals(filters, directory);
  return jsonDto(Paginated(ProfessionalRowDTO), page);
});
