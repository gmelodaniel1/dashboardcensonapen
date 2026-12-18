import type { TaxonomyDTO } from '../schemas/dtos';
import { ConditionGroupId } from '../schemas/enums';
import { conditionsOf } from './conditions';
import {
  ACCESS_TYPE_LABELS,
  AGE_GROUP_LABELS,
  CENTER_TYPE_LABELS,
  CONDITION_GROUP_LABELS,
  LEGAL_NATURE_LABELS,
  MACRO_REGION_LABELS,
  MODALITY_LABELS,
  PILLAR_LABELS,
  PROFESSION_LABELS,
  SERVICE_STATUS_LABELS,
} from './labels';
import { UF_TABLE } from './uf';

/** Rótulos de todos os enums de filtro, as UFs e as condições, para a UI e para a API. */
export function buildTaxonomyDTO(): TaxonomyDTO {
  return {
    labels: {
      regions: { ...MACRO_REGION_LABELS },
      types: { ...CENTER_TYPE_LABELS },
      natures: { ...LEGAL_NATURE_LABELS },
      pillars: { ...PILLAR_LABELS },
      modalities: { ...MODALITY_LABELS },
      access: { ...ACCESS_TYPE_LABELS },
      professions: { ...PROFESSION_LABELS },
      ageGroups: { ...AGE_GROUP_LABELS },
      statuses: { ...SERVICE_STATUS_LABELS },
    },
    ufs: UF_TABLE.map((u) => ({ code: u.code, name: u.name, region: u.region })),
    conditionGroups: ConditionGroupId.options.map((id) => ({
      id,
      label: CONDITION_GROUP_LABELS[id],
      conditions: conditionsOf(id).map((c) => ({ id: c.id, label: c.label })),
    })),
  };
}
