import { DatasetVersionDTO } from '@/domain/schemas/dtos';
import { getServices } from '@/server/container';
import { jsonDto, withErrorHandling } from '@/server/http/responses';

// Consultada a cada 30 s pelos navegadores abertos (DataFreshnessWatcher). Lê só o snapshot em cache.
export const GET = withErrorHandling(async () =>
  jsonDto(DatasetVersionDTO, await getServices().freshness.getVersion()),
);
