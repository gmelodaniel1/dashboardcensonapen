import { describe, expect, it } from 'vitest';

import {
  AcademicTitle,
  AccessType,
  AffiliationRole,
  AgeGroup,
  AnvisaStatus,
  CenterType,
  ConditionGroupId,
  EquipmentPurpose,
  LegalNature,
  MacroRegion,
  Modality,
  Pillar,
  Profession,
  ServiceStatus,
  UF,
} from './enums';

describe('enums (III Censo NAPeN)', () => {
  it('têm os valores exatos do domínio, na ordem declarada', () => {
    expect(MacroRegion.options).toEqual(['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul']);
    expect(CenterType.options).toEqual([
      'PUBLIC_ACADEMIC',
      'PRIVATE_CLINIC',
      'HOSPITAL',
      'INNOVATION_HUB',
    ]);
    expect(LegalNature.options).toEqual(['PUBLICO', 'PRIVADO', 'FILANTROPICO', 'MISTO']);
    expect(Pillar.options).toEqual(['ASSISTENCIA', 'PESQUISA', 'ENSINO', 'EXTENSAO', 'INOVACAO']);
    expect(AccessType.options).toEqual([
      'SUS_GRATUITO',
      'PESQUISA_VOLUNTARIOS',
      'PARTICULAR',
      'CONVENIO',
      'FILANTROPICO_GRATUITO',
    ]);
    expect(AgeGroup.options).toEqual(['CRIANCAS', 'ADOLESCENTES', 'ADULTOS', 'IDOSOS']);
    expect(ServiceStatus.options).toEqual(['ATIVO', 'EM_IMPLANTACAO', 'PAUSADO']);
    expect(AffiliationRole.options).toEqual(['Coordenador', 'Pesquisador', 'Clínico Associado']);
    expect(EquipmentPurpose.options).toEqual(['CLINICAL', 'RESEARCH']);
    expect(AnvisaStatus.options).toEqual([
      'REGISTRADO',
      'NAO_REGISTRADO',
      'USO_PESQUISA',
      'NAO_INFORMADO',
    ]);
  });

  it('UF tem 27 valores; Modality 14; Profession 10; AcademicTitle 5; ConditionGroupId 6', () => {
    expect(UF.options).toHaveLength(27);
    expect(Modality.options).toHaveLength(14);
    expect(Profession.options).toHaveLength(10);
    expect(AcademicTitle.options).toHaveLength(5);
    expect(ConditionGroupId.options).toHaveLength(6);
  });

  it('rejeitam valores fora do enum', () => {
    expect(UF.safeParse('XX').success).toBe(false);
    expect(Modality.safeParse('rtms').success).toBe(false);
    expect(UF.safeParse('PE').success).toBe(true);
  });
});
