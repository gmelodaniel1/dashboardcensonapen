import { describe, expect, it } from 'vitest';

import type { CenterSummaryDTO, EquipmentRowDTO, ProfessionalRowDTO } from '@/domain/schemas/dtos';

import { paginate, parseSort, sortRows } from './paginate-sort';

const professional = (
  id: string,
  fullName: string,
  profession: ProfessionalRowDTO['profession'] = 'Médico',
  centers = 1,
): ProfessionalRowDTO => ({
  id,
  fullName,
  title: 'Doutor',
  profession,
  specialties: [],
  centers: Array.from({ length: centers }, (_, i) => ({
    id: `c${i}`,
    name: `Centro ${i}`,
    stateCode: 'PE' as const,
    role: 'Pesquisador' as const,
  })),
});

const center = (
  id: string,
  name: string,
  stateCode: CenterSummaryDTO['stateCode'],
  professionalsCount: number,
  equipmentUnits: number,
): CenterSummaryDTO => ({
  id,
  name,
  institutionName: 'Inst',
  type: 'PUBLIC_ACADEMIC',
  legalNature: 'PUBLICO',
  city: 'X',
  stateCode,
  macroRegion: 'Nordeste',
  pillars: [],
  modalities: [],
  accessTypes: [],
  professionalsCount,
  equipmentUnits,
  isVerifiedMember: true,
});

const equipment = (
  id: string,
  name: string,
  manufacturer: string,
  quantity: number,
  stateCode: EquipmentRowDTO['center']['stateCode'] = 'PE',
): EquipmentRowDTO => ({
  id,
  name,
  manufacturer,
  modalities: ['tDCS'],
  quantity,
  anvisaStatus: 'REGISTRADO',
  purposes: ['CLINICAL'],
  center: { id: 'c1', name: 'Centro', city: 'Recife', stateCode },
});

const ids = (rows: readonly { id: string }[]) => rows.map((r) => r.id);

describe('parseSort (whitelist com fallback)', () => {
  it('valor inválido usa o padrão da aba', () => {
    expect(parseSort('centers', 'foo:asc')).toBe('name:asc');
    expect(parseSort('centers', undefined)).toBe('name:asc');
    expect(parseSort('professionals', 'lixo')).toBe('name:asc');
    expect(parseSort('equipments', undefined)).toBe('units:desc');
    expect(parseSort('equipments', '')).toBe('units:desc');
  });

  it('aceita as opções válidas de cada aba', () => {
    for (const s of [
      'name:asc',
      'name:desc',
      'state:asc',
      'professionals:desc',
      'equipment:desc',
    ]) {
      expect(parseSort('centers', s)).toBe(s);
    }
    for (const s of ['name:asc', 'name:desc', 'profession:asc', 'centers:desc']) {
      expect(parseSort('professionals', s)).toBe(s);
    }
    for (const s of ['units:desc', 'name:asc', 'manufacturer:asc', 'state:asc']) {
      expect(parseSort('equipments', s)).toBe(s);
    }
  });

  it('uma opção válida em OUTRA aba cai no padrão', () => {
    expect(parseSort('professionals', 'state:asc')).toBe('name:asc');
    expect(parseSort('centers', 'units:desc')).toBe('name:asc');
  });
});

describe('sortRows', () => {
  it('P1: ordenação alfabética pt-BR, sem diferenciar acento/caixa; empate desempata por id (estável)', () => {
    const rows = [
      professional('p3', 'Zélia'),
      professional('p2', 'alvaro'),
      professional('p1', 'Álvaro'),
      professional('p4', 'Bruno'),
    ];
    expect(ids(sortRows(rows, 'name:asc', 'professionals'))).toEqual(['p1', 'p2', 'p4', 'p3']);
    // desc inverte o campo, mas o desempate por id continua ascendente
    expect(ids(sortRows(rows, 'name:desc', 'professionals'))).toEqual(['p3', 'p4', 'p1', 'p2']);
  });

  it('não altera o array de entrada', () => {
    const rows = [professional('p2', 'B'), professional('p1', 'A')];
    sortRows(rows, 'name:asc', 'professionals');
    expect(ids(rows)).toEqual(['p2', 'p1']);
  });

  it('professionals: por profissão e por nº de centros (desc)', () => {
    const rows = [
      professional('p1', 'A', 'Psicólogo', 1),
      professional('p2', 'B', 'Fisioterapeuta', 3),
      professional('p3', 'C', 'Médico', 2),
    ];
    expect(ids(sortRows(rows, 'profession:asc', 'professionals'))).toEqual(['p2', 'p3', 'p1']);
    expect(ids(sortRows(rows, 'centers:desc', 'professionals'))).toEqual(['p2', 'p3', 'p1']);
  });

  it('centers: por nome, UF, profissionais e equipamentos', () => {
    const rows = [
      center('c1', 'Beta', 'SP', 5, 1),
      center('c2', 'Alfa', 'PE', 9, 7),
      center('c3', 'Gama', 'BA', 5, 7),
    ];
    expect(ids(sortRows(rows, 'name:asc', 'centers'))).toEqual(['c2', 'c1', 'c3']);
    expect(ids(sortRows(rows, 'name:desc', 'centers'))).toEqual(['c3', 'c1', 'c2']);
    expect(ids(sortRows(rows, 'state:asc', 'centers'))).toEqual(['c3', 'c2', 'c1']);
    expect(ids(sortRows(rows, 'professionals:desc', 'centers'))).toEqual(['c2', 'c1', 'c3']); // 9, 5, 5 (empate → id)
    expect(ids(sortRows(rows, 'equipment:desc', 'centers'))).toEqual(['c2', 'c3', 'c1']); // 7, 7 (empate → id), 1
  });

  it('equipments: unidades (desc) é o padrão; também por nome, fabricante e UF', () => {
    const rows = [
      equipment('e1', 'Zeta', 'Beta', 1, 'SP'),
      equipment('e2', 'Alfa', 'Gama', 4, 'BA'),
      equipment('e3', 'Mega', 'Alfa', 4, 'PE'),
    ];
    expect(ids(sortRows(rows, 'units:desc', 'equipments'))).toEqual(['e2', 'e3', 'e1']);
    expect(ids(sortRows(rows, 'name:asc', 'equipments'))).toEqual(['e2', 'e3', 'e1']);
    expect(ids(sortRows(rows, 'manufacturer:asc', 'equipments'))).toEqual(['e3', 'e1', 'e2']);
    expect(ids(sortRows(rows, 'state:asc', 'equipments'))).toEqual(['e2', 'e3', 'e1']);
  });

  it('chave de ordenação inválida usa o padrão da aba', () => {
    const rows = [equipment('e1', 'A', 'X', 1), equipment('e2', 'B', 'X', 5)];
    expect(ids(sortRows(rows, 'lixo', 'equipments'))).toEqual(['e2', 'e1']);
  });
});

describe('paginate', () => {
  const rows = Array.from({ length: 45 }, (_, i) => ({ id: `r${i}` }));

  it('devolve a página pedida com os totais', () => {
    const p = paginate(rows, 2, 20);
    expect(p).toMatchObject({ page: 2, pageSize: 20, total: 45, totalPages: 3 });
    expect(ids(p.items)).toEqual(rows.slice(20, 40).map((r) => r.id));
  });

  it('a última página pode ser parcial', () => {
    expect(paginate(rows, 3, 20).items).toHaveLength(5);
  });

  it('P2: page acima do total é ajustada à última página', () => {
    const p = paginate(rows, 99, 20);
    expect(p.page).toBe(3);
    expect(p.items).toHaveLength(5);
  });

  it('P2: total 0 → totalPages 1, items vazio, page 1', () => {
    expect(paginate([], 5, 20)).toEqual({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
      totalPages: 1,
    });
  });

  it('page < 1 vira 1; pageSize fora de 1..100 é ajustado', () => {
    expect(paginate(rows, 0, 20).page).toBe(1);
    expect(paginate(rows, 1, 500).pageSize).toBe(100);
    expect(paginate(rows, 1, 0).pageSize).toBe(1);
  });
});
