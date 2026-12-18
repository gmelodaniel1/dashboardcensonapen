import { TaxonomyDTO } from '@/domain/schemas/dtos';
import { buildTaxonomyDTO } from '@/domain/taxonomy/taxonomy-dto';
import { jsonDto, withErrorHandling } from '@/server/http/responses';

export const GET = withErrorHandling(async () => jsonDto(TaxonomyDTO, buildTaxonomyDTO()));
