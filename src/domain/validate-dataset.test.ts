import { describe, expect, it } from 'vitest';

import type { NapenDataset } from './schemas/entities';
import { validateDataset, type DatasetIssue } from './validate-dataset';

const NOW = new Date('2026-11-12T12:00:00Z');

/** Acesso por índice que falha com clareza (o projeto proíbe `!`). */
function at<T>(list: readonly T[], index: number): T {
  const item = list[index];
  if (item === undefined) throw new Error(`sem item no índice ${index}`);
  return item;
}

/** Dataset mínimo e válido. Cada teste parte dele e quebra UMA regra. */
function base(): NapenDataset {
  return {
    centers: [
      {
        id: 'c1',
        name: 'Centro Um',
        institutionName: 'Instituição Um',
        type: 'PUBLIC_ACADEMIC',
        legalNature: 'PUBLICO',
        declaredPillars: ['PESQUISA'],
        location: {
          address: 'Rua A, 1',
          city: 'Recife',
          cityIbgeCode: '2611606',
          stateCode: 'PE',
        },
        contact: { email: 'um@centro.example.br' },
        isVerifiedMember: true,
        joinedYear: 2020,
        updatedAt: '2026-01-01T00:00:00Z',
      },
      {
        id: 'c2',
        name: 'Centro Dois',
        institutionName: 'Instituição Dois',
        type: 'HOSPITAL',
        legalNature: 'PRIVADO',
        declaredPillars: ['ASSISTENCIA'],
        location: {
          address: 'Rua B, 2',
          city: 'São Paulo',
          cityIbgeCode: '3550308',
          stateCode: 'SP',
        },
        contact: { email: 'dois@centro.example.br' },
        isVerifiedMember: false,
        joinedYear: 2021,
        updatedAt: '2026-01-01T00:00:00Z',
      },
    ],
    professionals: [
      {
        id: 'p1',
        fullName: 'Ana Souza',
        title: 'Doutor',
        profession: 'Médico',
        specialties: [],
      },
    ],
    affiliations: [{ centerId: 'c1', professionalId: 'p1', role: 'Coordenador' }],
    equipments: [
      {
        id: 'e1',
        centerId: 'c1',
        name: 'Estimulador X',
        manufacturer: 'Fabricante',
        modalities: ['tDCS'],
        quantity: 1,
        anvisaStatus: 'REGISTRADO',
        purposes: ['CLINICAL'],
      },
    ],
    services: [
      {
        id: 's1',
        centerId: 'c1',
        name: 'Serviço',
        pillar: 'ASSISTENCIA',
        conditionIds: ['avc'],
        modalitiesUsed: ['tDCS'],
        accessTypes: ['SUS_GRATUITO'],
      },
    ],
  };
}

const codes = (issues: DatasetIssue[]) => issues.map((i) => i.code);

describe('validateDataset', () => {
  it('dataset válido devolve []', () => {
    expect(validateDataset(base(), NOW)).toEqual([]);
  });

  it('id duplicado em centers', () => {
    const ds = base();
    ds.centers.push({ ...structuredClone(at(ds.centers, 0)), name: 'Clone' });
    const issues = validateDataset(ds, NOW);
    expect(issues).toEqual([
      expect.objectContaining({ code: 'DUPLICATE_ID', entity: 'centers', id: 'c1' }),
    ]);
  });

  it.each([
    ['professionals', (ds: NapenDataset) => ds.professionals.push({ ...at(ds.professionals, 0) })],
    ['equipments', (ds: NapenDataset) => ds.equipments.push({ ...at(ds.equipments, 0) })],
    ['services', (ds: NapenDataset) => ds.services.push({ ...at(ds.services, 0) })],
  ] as const)('id duplicado em %s', (entity, mutate) => {
    const ds = base();
    mutate(ds);
    const issues = validateDataset(ds, NOW).filter((i) => i.code === 'DUPLICATE_ID');
    expect(issues).toHaveLength(1);
    expect(issues[0]?.entity).toBe(entity);
  });

  it('afiliação duplicada (mesmo centro e profissional)', () => {
    const ds = base();
    ds.affiliations.push({ centerId: 'c1', professionalId: 'p1', role: 'Pesquisador' });
    expect(validateDataset(ds, NOW)).toEqual([
      expect.objectContaining({ code: 'DUPLICATE_AFFILIATION', entity: 'affiliations' }),
    ]);
  });

  it('o mesmo profissional em centros diferentes NÃO é duplicata', () => {
    const ds = base();
    ds.affiliations.push({ centerId: 'c2', professionalId: 'p1', role: 'Pesquisador' });
    expect(validateDataset(ds, NOW)).toEqual([]);
  });

  it('equipamento com centerId inexistente', () => {
    const ds = base();
    ds.equipments[0] = { ...at(ds.equipments, 0), centerId: 'nao-existe' };
    expect(validateDataset(ds, NOW)).toEqual([
      expect.objectContaining({ code: 'DANGLING_REF', entity: 'equipments', id: 'e1' }),
    ]);
  });

  it('serviço com centerId inexistente', () => {
    const ds = base();
    ds.services[0] = { ...at(ds.services, 0), centerId: 'nao-existe' };
    expect(codes(validateDataset(ds, NOW))).toEqual(['DANGLING_REF']);
  });

  it('afiliação com professionalId inexistente', () => {
    const ds = base();
    ds.affiliations.push({ centerId: 'c1', professionalId: 'fantasma', role: 'Pesquisador' });
    expect(validateDataset(ds, NOW)).toEqual([
      expect.objectContaining({ code: 'DANGLING_REF', entity: 'affiliations' }),
    ]);
  });

  it('afiliação com centerId inexistente', () => {
    const ds = base();
    ds.affiliations.push({ centerId: 'fantasma', professionalId: 'p1', role: 'Pesquisador' });
    expect(codes(validateDataset(ds, NOW))).toEqual(['DANGLING_REF']);
  });

  it('profissional sem nenhum vínculo', () => {
    const ds = base();
    ds.professionals.push({
      id: 'p2',
      fullName: 'Bruno Lima',
      title: 'Mestre',
      profession: 'Psicólogo',
      specialties: [],
    });
    expect(validateDataset(ds, NOW)).toEqual([
      expect.objectContaining({ code: 'ORPHAN_PROFESSIONAL', entity: 'professionals', id: 'p2' }),
    ]);
  });

  it('conditionIds fora da taxonomia', () => {
    const ds = base();
    ds.services[0] = { ...at(ds.services, 0), conditionIds: ['avc', 'doenca-inventada'] };
    const issues = validateDataset(ds, NOW);
    expect(issues).toEqual([
      expect.objectContaining({ code: 'UNKNOWN_CONDITION', entity: 'services', id: 's1' }),
    ]);
    expect(issues[0]?.detail).toContain('doenca-inventada');
  });

  it('joinedYear no futuro (com `now` injetado)', () => {
    const ds = base();
    ds.centers[0] = { ...at(ds.centers, 0), joinedYear: 2027 };
    expect(validateDataset(ds, NOW)).toEqual([
      expect.objectContaining({ code: 'FUTURE_JOINED_YEAR', entity: 'centers', id: 'c1' }),
    ]);
    // o mesmo dado é válido se "hoje" for 2027
    expect(validateDataset(ds, new Date('2027-03-01T00:00:00Z'))).toEqual([]);
  });

  it('joinedYear no ano corrente é válido', () => {
    const ds = base();
    ds.centers[0] = { ...at(ds.centers, 0), joinedYear: 2026 };
    expect(validateDataset(ds, NOW)).toEqual([]);
  });

  it('cityIbgeCode de SP (35…) com stateCode PE → IBGE_UF_MISMATCH', () => {
    const ds = base();
    const c = at(ds.centers, 0);
    ds.centers[0] = { ...c, location: { ...c.location, cityIbgeCode: '3550308' } };
    expect(validateDataset(ds, NOW)).toEqual([
      expect.objectContaining({ code: 'IBGE_UF_MISMATCH', entity: 'centers', id: 'c1' }),
    ]);
  });

  it('prefixo IBGE inexistente (99…) também é IBGE_UF_MISMATCH', () => {
    const ds = base();
    const c = at(ds.centers, 0);
    ds.centers[0] = { ...c, location: { ...c.location, cityIbgeCode: '9911111' } };
    expect(codes(validateDataset(ds, NOW))).toEqual(['IBGE_UF_MISMATCH']);
  });

  it('devolve uma issue por violação (várias de uma vez)', () => {
    const ds = base();
    ds.equipments[0] = { ...at(ds.equipments, 0), centerId: 'x' };
    ds.services[0] = { ...at(ds.services, 0), conditionIds: ['zzz'] };
    ds.centers[1] = { ...at(ds.centers, 1), joinedYear: 2099 };
    expect(codes(validateDataset(ds, NOW)).sort()).toEqual([
      'DANGLING_REF',
      'FUTURE_JOINED_YEAR',
      'UNKNOWN_CONDITION',
    ]);
  });

  it('não altera o dataset recebido', () => {
    const ds = base();
    const snapshot = structuredClone(ds);
    validateDataset(ds, NOW);
    expect(ds).toEqual(snapshot);
  });
});
