import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../test/fixtures/mini-dataset';
import { Modality } from '@/domain/schemas/enums';

import { buildIndex, type DatasetIndex } from './dataset-index';

const index: DatasetIndex = buildIndex(miniDataset);

const derived = (id: string) => {
  const d = index.derived.get(id);
  if (!d) throw new Error(`sem derivados para ${id}`);
  return d;
};

describe('buildIndex: estrutura', () => {
  it('indexa todas as entidades por id e preserva a ordem do dataset', () => {
    expect(index.centerIds).toEqual(miniDataset.centers.map((c) => c.id));
    expect(index.centers.get('c1')?.acronym).toBe('LANA');
    expect(index.professionals.get('p2')?.fullName).toContain('Silva');
    expect(index.equipments.size).toBe(miniDataset.equipments.length);
    expect(index.services.size).toBe(miniDataset.services.length);
  });

  it('monta as adjacências por centro e por profissional', () => {
    expect(index.servicesByCenter.get('c1')?.map((s) => s.id)).toEqual(['s1', 's2']);
    expect(index.equipmentsByCenter.get('c4')?.map((e) => e.id)).toEqual(['e5', 'e6']);
    expect(index.affiliationsByCenter.get('c1')?.map((a) => a.professionalId)).toEqual([
      'p1',
      'p2',
      'p12',
    ]);
  });

  it('o profissional Silva (p2) tem 2 vínculos', () => {
    expect(index.affiliationsByProfessional.get('p2')).toHaveLength(2);
  });

  it('centro sem serviços/equipamentos tem listas vazias (não undefined)', () => {
    expect(index.servicesByCenter.get('c6')).toEqual([]);
    expect(index.equipmentsByCenter.get('c8')).toEqual([]);
  });

  it('é imutável: as listas das adjacências e dos derivados estão congeladas', () => {
    expect(Object.isFrozen(index)).toBe(true);
    expect(Object.isFrozen(index.servicesByCenter.get('c1'))).toBe(true);
    expect(Object.isFrozen(derived('c1').modalities)).toBe(true);
  });
});

describe('buildIndex: derivados (SPEC §4.2)', () => {
  it('F5: modalities inclui rTMS para o centro que só tem rTMS em equipamento', () => {
    expect(derived('c4').modalities).toContain('rTMS');
  });

  it('F9: exclui a modalidade de equipamento com quantity 0', () => {
    expect(derived('c3').modalities).not.toContain('iTBS_cTBS');
    expect(derived('c3').modalities).toContain('rTMS'); // vem do serviço s5
  });

  it('une modalidades de equipamentos (qty>0) e de serviços', () => {
    expect(derived('c1').modalities).toEqual(['tDCS', 'rTMS']);
  });

  it('F11: pillars inclui ENSINO quando só um serviço o declara', () => {
    expect(index.centers.get('c3')?.declaredPillars).not.toContain('ENSINO');
    expect(derived('c3').pillars).toContain('ENSINO');
  });

  it('pillars = declarados ∪ serviços, na ordem do enum', () => {
    expect(derived('c1').pillars).toEqual(['ASSISTENCIA', 'PESQUISA', 'ENSINO']);
  });

  it('macroRegion correto para um centro de cada região', () => {
    expect(derived('c1').macroRegion).toBe('Nordeste');
    expect(derived('c2').macroRegion).toBe('Sudeste');
    expect(derived('c4').macroRegion).toBe('Sul');
    expect(derived('c6').macroRegion).toBe('Centro-Oeste');
    expect(derived('c7').macroRegion).toBe('Norte');
  });

  it('accessTypes e conditionIds são a união dos serviços', () => {
    expect(derived('c2').accessTypes).toEqual(['PARTICULAR', 'CONVENIO']);
    // ordem da taxonomia: parkinson (reabilitação) → depressão (saúde mental) → migrânea (dor)
    expect(derived('c2').conditionIds).toEqual(['parkinson', 'depressao-refrataria', 'migranea']);
  });

  it('professions: profissões dos vinculados, na ordem do enum', () => {
    expect(derived('c1').professions).toEqual(['Fisioterapeuta', 'Médico']);
  });

  it('centro sem serviços: accessTypes = [] e conditionIds = []', () => {
    expect(derived('c6').accessTypes).toEqual([]);
    expect(derived('c6').conditionIds).toEqual([]);
  });

  it('os conjuntos derivados saem na ordem do enum, de forma determinística', () => {
    for (const id of index.centerIds) {
      const mods = derived(id).modalities;
      const sorted = [...mods].sort(
        (a, b) => Modality.options.indexOf(a) - Modality.options.indexOf(b),
      );
      expect(mods).toEqual(sorted);
    }
    expect(buildIndex(miniDataset).derived.get('c2')).toEqual(derived('c2'));
  });
});

describe('buildIndex: haystacks', () => {
  it('centerHaystack tem nome da UF, cidade, sigla, rótulos e aliases das condições', () => {
    const h = index.centerHaystack.get('c1') ?? '';
    expect(h).toContain('pernambuco');
    expect(h).toContain('recife');
    expect(h).toContain('lana');
    expect(h).toContain('universidade federal de pernambuco');
    expect(h).toContain('depressao refrataria'); // rótulo da condição
    expect(h).toContain('acidente vascular cerebral'); // alias de `avc`
  });

  it('centerHaystack inclui nomes de serviços e rótulos das modalidades derivadas', () => {
    const h = index.centerHaystack.get('c3') ?? '';
    expect(h).toContain('rtms pelo sus');
    expect(h).toContain('rtms');
    expect(index.centerHaystack.get('c4')).toContain('rtms'); // só em equipamento
  });

  it('centerHaystack está normalizado (sem acento nem maiúsculas)', () => {
    const h = index.centerHaystack.get('c2') ?? '';
    expect(h).toContain('sao paulo');
    expect(h).toBe(h.toLowerCase());
    expect(h).not.toMatch(/[áéíóúãõç]/);
  });

  it('professionalHaystack tem o nome e as especialidades', () => {
    const h = index.professionalHaystack.get('p1') ?? '';
    expect(h).toContain('ana beatriz souza');
    expect(h).toContain('neuromodulacao');
  });
});
