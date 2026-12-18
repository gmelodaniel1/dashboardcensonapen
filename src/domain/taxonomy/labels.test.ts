import { describe, expect, it } from 'vitest';

import * as enums from '../schemas/enums';
import {
  ACADEMIC_TITLE_LABELS,
  ACCESS_TYPE_LABELS,
  AFFILIATION_ROLE_LABELS,
  AGE_GROUP_LABELS,
  ANVISA_STATUS_LABELS,
  CENTER_TYPE_LABELS,
  CONDITION_GROUP_LABELS,
  EQUIPMENT_PURPOSE_LABELS,
  LEGAL_NATURE_LABELS,
  MACRO_REGION_LABELS,
  MODALITY_LABELS,
  PILLAR_LABELS,
  PROFESSION_LABELS,
  SERVICE_STATUS_LABELS,
  UF_LABELS,
} from './labels';

// Cada enum com o seu mapa de rótulos. Se um enum ganhar um valor sem rótulo, o teste falha.
const cases: [string, { options: readonly string[] }, Record<string, string>][] = [
  ['MacroRegion', enums.MacroRegion, MACRO_REGION_LABELS],
  ['UF', enums.UF, UF_LABELS],
  ['CenterType', enums.CenterType, CENTER_TYPE_LABELS],
  ['LegalNature', enums.LegalNature, LEGAL_NATURE_LABELS],
  ['Pillar', enums.Pillar, PILLAR_LABELS],
  ['AccessType', enums.AccessType, ACCESS_TYPE_LABELS],
  ['Modality', enums.Modality, MODALITY_LABELS],
  ['AcademicTitle', enums.AcademicTitle, ACADEMIC_TITLE_LABELS],
  ['Profession', enums.Profession, PROFESSION_LABELS],
  ['AffiliationRole', enums.AffiliationRole, AFFILIATION_ROLE_LABELS],
  ['AnvisaStatus', enums.AnvisaStatus, ANVISA_STATUS_LABELS],
  ['EquipmentPurpose', enums.EquipmentPurpose, EQUIPMENT_PURPOSE_LABELS],
  ['ConditionGroupId', enums.ConditionGroupId, CONDITION_GROUP_LABELS],
  ['AgeGroup', enums.AgeGroup, AGE_GROUP_LABELS],
  ['ServiceStatus', enums.ServiceStatus, SERVICE_STATUS_LABELS],
];

describe('rótulos pt-BR', () => {
  it.each(cases)(
    '%s: todo valor tem rótulo não vazio, e só valores do enum',
    (_n, schema, labels) => {
      for (const value of schema.options) {
        const label = labels[value];
        expect(typeof label, `${value} sem rótulo`).toBe('string');
        expect(label?.trim().length, `${value} com rótulo vazio`).toBeGreaterThan(0);
      }
      expect(Object.keys(labels).sort()).toEqual([...schema.options].sort());
    },
  );

  it('rótulos específicos do III Censo NAPeN', () => {
    expect(MODALITY_LABELS.tDCS).toBe('ETCC / tDCS');
    expect(MODALITY_LABELS.rTMS).toBe('EMT / rTMS');
    expect(MODALITY_LABELS.iTBS_cTBS).toBe('iTBS/cTBS');
    expect(MODALITY_LABELS.LIFU_tFUS).toBe('LIFU/tFUS');
    expect(MODALITY_LABELS.Navigated_TMS).toBe('TMS Neuronavegada');
    expect(MODALITY_LABELS.Neurofeedback_EEG).toBe('Neurofeedback/qEEG');
    expect(ACCESS_TYPE_LABELS.SUS_GRATUITO).toBe('SUS');
    expect(PILLAR_LABELS.ASSISTENCIA).toBe('Assistência clínica');
    expect(PILLAR_LABELS.PESQUISA).toBe('Pesquisa científica');
    expect(CENTER_TYPE_LABELS.PUBLIC_ACADEMIC).toBe('Acadêmico/Público');
    expect(ANVISA_STATUS_LABELS.USO_PESQUISA).toBe('Uso em pesquisa');
  });

  it('o rótulo da UF é o nome do estado', () => {
    expect(UF_LABELS.PE).toBe('Pernambuco');
    expect(UF_LABELS.DF).toBe('Distrito Federal');
  });
});
