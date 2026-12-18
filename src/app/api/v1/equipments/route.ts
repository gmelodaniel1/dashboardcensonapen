import { EquipmentRowDTO, Paginated } from '@/domain/schemas/dtos';
import { getServices } from '@/server/container';
import { parseApiRequest } from '@/server/http/parse-request';
import { jsonDto, withErrorHandling } from '@/server/http/responses';

export const GET = withErrorHandling(async (request) => {
  const { filters, directory } = parseApiRequest(request);
  const page = await getServices().directory.listEquipments(filters, directory);
  return jsonDto(Paginated(EquipmentRowDTO), page);
});
