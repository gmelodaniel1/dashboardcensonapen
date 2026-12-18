import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../test/fixtures/mini-dataset';
import {
  CenterDetailDTO,
  CenterMarkerDTO,
  CenterSummaryDTO,
  EquipmentRowDTO,
  ProfessionalRowDTO,
} from '@/domain/schemas/dtos';

import { buildIndex } from './dataset-index';
import {
  toCenterDetail,
  toCenterMarker,
  toCenterSummary,
  toEquipmentRow,
  toProfessionalRow,
} from './projections';

const index = buildIndex(miniDataset);

function need<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`esperava ${what}`);
  return value;
}

describe('toCenterSummary', () => {
  it('passa em CenterSummaryDTO e traz derivados e contagens do centro', () => {
    const dto = need(toCenterSummary(index, 'c1'), 'c1');
    expect(CenterSummaryDTO.safeParse(dto).success).toBe(true);
    expect(dto).toMatchObject({
      id: 'c1',
      acronym: 'LANA',
      city: 'Recife',
      stateCode: 'PE',
      macroRegion: 'Nordeste',
      pillars: ['ASSISTENCIA', 'PESQUISA', 'ENSINO'],
      modalities: ['tDCS', 'rTMS'],
      accessTypes: ['SUS_GRATUITO', 'PESQUISA_VOLUNTARIOS'],
      professionalsCount: 3,
      equipmentUnits: 3,
      isVerifiedMember: true,
    });
  });

  it('não inclui `acronym` quando o centro não tem', () => {
    expect(toCenterSummary(index, 'c2')).not.toHaveProperty('acronym');
  });

  it('centro inexistente → undefined', () => {
    expect(toCenterSummary(index, 'nao-existe')).toBeUndefined();
  });
});

describe('toCenterMarker', () => {
  it('passa em CenterMarkerDTO', () => {
    const dto = need(toCenterMarker(index, 'c1'), 'marker');
    expect(CenterMarkerDTO.safeParse(dto).success).toBe(true);
    expect(dto).toMatchObject({ lat: -8.0476, lng: -34.9511, cityIbgeCode: '2611606' });
  });

  it('centro sem coordenadas → undefined', () => {
    expect(toCenterMarker(index, 'c5')).toBeUndefined();
  });
});

describe('toCenterDetail', () => {
  const detail = need(toCenterDetail(index, 'c1'), 'detalhe de c1');

  it('passa em CenterDetailDTO', () => {
    expect(CenterDetailDTO.safeParse(detail).success).toBe(true);
  });

  it('team ordenado por papel (Coordenador > Pesquisador > Clínico) e depois por nome', () => {
    expect(detail.team.map((t) => [t.role, t.fullName])).toEqual([
      ['Coordenador', 'Ana Beatriz Souza'],
      ['Pesquisador', 'Carlos Eduardo Silva'],
      ['Clínico Associado', 'Álvaro Teixeira Gomes'],
    ]);
  });

  it('o desempate por nome dentro do mesmo papel usa a ordem pt-BR', () => {
    const c9 = need(toCenterDetail(index, 'c2'), 'c2'); // Coordenador Paulo + Clínico Carlos
    expect(c9.team.map((t) => t.role)).toEqual(['Coordenador', 'Clínico Associado']);
  });

  it('traduz conditionIds em { id, label }', () => {
    const s2 = need(
      detail.services.find((s) => s.id === 's2'),
      's2',
    );
    expect(s2.conditions).toEqual([{ id: 'avc', label: 'AVC' }]);
  });

  it('não expõe centerId nos equipamentos e serviços, nem conditionIds nos serviços', () => {
    for (const e of detail.equipments) expect(e).not.toHaveProperty('centerId');
    for (const s of detail.services) {
      expect(s).not.toHaveProperty('centerId');
      expect(s).not.toHaveProperty('conditionIds');
    }
    expect(detail.equipments.map((e) => e.id)).toEqual(['e1', 'e2']);
  });

  it('inclui endereço, contato, coordenadas e ano de entrada', () => {
    expect(detail.address).toContain('Moraes Rego');
    expect(detail.contact.email).toBe('contato@lana.example.br');
    expect(detail.coordinates).toEqual({ lat: -8.0476, lng: -34.9511 });
    expect(detail.joinedYear).toBe(2019);
  });

  it('centro sem coordenadas e sem serviços ainda gera um detalhe válido', () => {
    const c5 = need(toCenterDetail(index, 'c5'), 'c5');
    expect(c5.coordinates).toBeUndefined();
    const c6 = need(toCenterDetail(index, 'c6'), 'c6');
    expect(c6.services).toEqual([]);
    expect(CenterDetailDTO.safeParse(c6).success).toBe(true);
  });

  it('centro inexistente → undefined', () => {
    expect(toCenterDetail(index, 'nao-existe')).toBeUndefined();
  });
});

describe('toProfessionalRow', () => {
  it('lista só os vínculos com centros do escopo (Silva com 1 dos 2 centros em C* → 1 centro)', () => {
    const one = need(toProfessionalRow(index, 'p2', ['c1']), 'p2');
    expect(one.centers).toHaveLength(1);
    expect(one.centers[0]).toEqual({
      id: 'c1',
      name: need(index.centers.get('c1'), 'c1').name,
      stateCode: 'PE',
      role: 'Pesquisador',
    });
    const both = need(toProfessionalRow(index, 'p2', new Set(['c1', 'c2'])), 'p2');
    expect(both.centers.map((c) => c.id)).toEqual(['c1', 'c2']);
  });

  it('passa em ProfessionalRowDTO; sem Lattes/ORCID as chaves ficam ausentes', () => {
    const row = need(toProfessionalRow(index, 'p9', ['c6']), 'p9');
    expect(ProfessionalRowDTO.safeParse(row).success).toBe(true);
    expect(row).not.toHaveProperty('lattesUrl');
    expect(row).not.toHaveProperty('orcid');
  });

  it('profissional inexistente → undefined', () => {
    expect(toProfessionalRow(index, 'nao-existe', ['c1'])).toBeUndefined();
  });
});

describe('toEquipmentRow', () => {
  it('passa em EquipmentRowDTO, sem centerId, com o centro resumido', () => {
    const row = need(toEquipmentRow(index, 'e4'), 'e4');
    expect(EquipmentRowDTO.safeParse(row).success).toBe(true);
    expect(row).not.toHaveProperty('centerId');
    expect(row.quantity).toBe(0);
    expect(row.center).toMatchObject({ id: 'c3', city: 'Campinas', stateCode: 'SP' });
  });

  it('equipamento inexistente → undefined', () => {
    expect(toEquipmentRow(index, 'nao-existe')).toBeUndefined();
  });
});
