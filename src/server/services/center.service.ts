import 'server-only';

import type { CenterDetailDTO } from '@/domain/schemas/dtos';

import { toCenterDetail } from '../engine/projections';
import type { ServiceDeps } from './types';

export interface CenterService {
  /** Ignora os filtros do dashboard: o detalhe de um centro é sempre completo. `null` se não existir. */
  getCenterDetail(id: string): Promise<CenterDetailDTO | null>;
}

export function createCenterService({ loadIndex }: ServiceDeps): CenterService {
  return {
    async getCenterDetail(id) {
      const { index } = await loadIndex();
      return toCenterDetail(index, id) ?? null;
    },
  };
}
