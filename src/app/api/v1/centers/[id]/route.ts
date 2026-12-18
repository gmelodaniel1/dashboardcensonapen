import { CenterDetailDTO } from '@/domain/schemas/dtos';
import { getServices } from '@/server/container';
import { HttpError, jsonDto, withErrorHandling } from '@/server/http/responses';

export const GET = withErrorHandling<{ params: Promise<{ id: string }> }>(
  async (_request, { params }) => {
    const { id } = await params;
    const detail = await getServices().center.getCenterDetail(id);
    if (detail === null) throw new HttpError('NOT_FOUND', 'Centro não encontrado.', 404);
    return jsonDto(CenterDetailDTO, detail);
  },
);
