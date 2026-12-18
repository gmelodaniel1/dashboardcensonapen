import { describe, expect, it } from 'vitest';

import {
  Center,
  CenterAffiliation,
  Equipment,
  NapenDataset,
  Professional,
  ServiceOffering,
} from './entities';

const validCenter = {
  id: 'c1',
  name: 'Laboratório de Neuromodulação',
  acronym: 'LANA',
  institutionName: 'Universidade Federal de Pernambuco',
  type: 'PUBLIC_ACADEMIC',
  legalNature: 'PUBLICO',
  declaredPillars: ['PESQUISA', 'ENSINO'],
  location: {
    address: 'Av. Prof. Moraes Rego, 1235',
    city: 'Recife',
    cityIbgeCode: '2611606',
    stateCode: 'PE',
    coordinates: { lat: -8.05, lng: -34.95 },
  },
  contact: { email: 'contato@lana.example.br' },
  isVerifiedMember: true,
  joinedYear: 2020,
  updatedAt: '2026-01-15T10:00:00Z',
};

const validProfessional = {
  id: 'p1',
  fullName: 'Ana Souza',
  title: 'Doutor',
  profession: 'Médico',
  specialties: ['Neurologia'],
  lattesUrl: 'http://lattes.cnpq.br/1234567890123456',
  orcid: '0000-0002-1825-009X',
};

const validEquipment = {
  id: 'e1',
  centerId: 'c1',
  name: 'Estimulador X',
  manufacturer: 'Fabricante Fictício',
  modalities: ['tDCS'],
  quantity: 2,
  anvisaStatus: 'REGISTRADO',
  purposes: ['CLINICAL'],
};

const validService = {
  id: 's1',
  centerId: 'c1',
  name: 'Reabilitação pós-AVC',
  pillar: 'ASSISTENCIA',
  conditionIds: ['avc'],
  modalitiesUsed: ['tDCS'],
  accessTypes: ['SUS_GRATUITO'],
};

/** Copia `base` aplicando `patch` (merge raso). */
const with_ = <T extends object>(base: T, patch: Record<string, unknown>): unknown => ({
  ...base,
  ...patch,
});

describe('Center', () => {
  it('aceita um centro válido (inclusive sem coordenadas, acrônimo e telefone)', () => {
    expect(Center.safeParse(validCenter).success).toBe(true);
    const { coordinates: _c, ...locationNoCoords } = validCenter.location;
    expect(
      Center.safeParse(with_(validCenter, { location: locationNoCoords, acronym: undefined }))
        .success,
    ).toBe(true);
  });

  it.each<[string, Record<string, unknown>]>([
    ['UF inválida', { location: { ...validCenter.location, stateCode: 'XX' } }],
    [
      'latitude fora do Brasil',
      { location: { ...validCenter.location, coordinates: { lat: 40, lng: -34.95 } } },
    ],
    [
      'longitude fora do Brasil',
      { location: { ...validCenter.location, coordinates: { lat: -8, lng: 10 } } },
    ],
    ['joinedYear < 2015', { joinedYear: 2014 }],
    ['joinedYear não inteiro', { joinedYear: 2020.5 }],
    ['e-mail inválido', { contact: { email: 'nao-e-email' } }],
    ['site inválido', { contact: { email: 'a@b.example.br', website: 'sem-protocolo' } }],
    ['instagram sem @', { contact: { email: 'a@b.example.br', instagram: 'lana' } }],
    [
      'cityIbgeCode com 6 dígitos',
      { location: { ...validCenter.location, cityIbgeCode: '261160' } },
    ],
    [
      'cityIbgeCode com 8 dígitos',
      { location: { ...validCenter.location, cityIbgeCode: '26116060' } },
    ],
    [
      'cityIbgeCode não numérico',
      { location: { ...validCenter.location, cityIbgeCode: '26116O6' } },
    ],
    ['updatedAt que não é ISO', { updatedAt: 'ontem' }],
    ['nome vazio', { name: '' }],
    ['tipo inválido', { type: 'LAB' }],
  ])('rejeita: %s', (_name, patch) => {
    expect(Center.safeParse(with_(validCenter, patch)).success).toBe(false);
  });
});

describe('Professional', () => {
  it('aceita um profissional válido, com ou sem Lattes/ORCID', () => {
    expect(Professional.safeParse(validProfessional).success).toBe(true);
    expect(
      Professional.safeParse(with_(validProfessional, { lattesUrl: undefined, orcid: undefined }))
        .success,
    ).toBe(true);
  });

  it.each<[string, Record<string, unknown>]>([
    ['Lattes com poucos dígitos', { lattesUrl: 'http://lattes.cnpq.br/123' }],
    ['Lattes de outro domínio', { lattesUrl: 'http://example.com/1234567890123456' }],
    ['ORCID mal formatado', { orcid: '0000-0002-1825' }],
    ['ORCID com dígito verificador inválido', { orcid: '0000-0002-1825-009Y' }],
    ['profissão inválida', { profession: 'Dentista' }],
    ['título inválido', { title: 'Livre-Docente' }],
  ])('rejeita: %s', (_name, patch) => {
    expect(Professional.safeParse(with_(validProfessional, patch)).success).toBe(false);
  });
});

describe('Equipment', () => {
  it('aceita quantity 0 (cadastrado, indisponível)', () => {
    expect(Equipment.safeParse(with_(validEquipment, { quantity: 0 })).success).toBe(true);
  });

  it.each<[string, Record<string, unknown>]>([
    ['quantity negativa', { quantity: -1 }],
    ['quantity fracionária', { quantity: 1.5 }],
    ['modalities vazio', { modalities: [] }],
    ['purposes vazio', { purposes: [] }],
    ['modalidade inválida', { modalities: ['laser'] }],
  ])('rejeita: %s', (_name, patch) => {
    expect(Equipment.safeParse(with_(validEquipment, patch)).success).toBe(false);
  });
});

describe('ServiceOffering', () => {
  it('aceita accessTypes vazio (ENSINO/INOVACAO)', () => {
    expect(ServiceOffering.safeParse(with_(validService, { accessTypes: [] })).success).toBe(true);
  });

  it('rejeita pilar inválido', () => {
    expect(ServiceOffering.safeParse(with_(validService, { pillar: 'LAZER' })).success).toBe(false);
  });
});

describe('CenterAffiliation e NapenDataset', () => {
  it('valida o vínculo', () => {
    expect(
      CenterAffiliation.safeParse({ centerId: 'c1', professionalId: 'p1', role: 'Coordenador' })
        .success,
    ).toBe(true);
    expect(
      CenterAffiliation.safeParse({ centerId: 'c1', professionalId: 'p1', role: 'Chefe' }).success,
    ).toBe(false);
  });

  it('valida o dataset completo', () => {
    const ds = {
      centers: [validCenter],
      professionals: [validProfessional],
      affiliations: [{ centerId: 'c1', professionalId: 'p1', role: 'Coordenador' }],
      equipments: [validEquipment],
      services: [validService],
    };
    expect(NapenDataset.safeParse(ds).success).toBe(true);
    expect(NapenDataset.safeParse({ ...ds, centers: [{ id: 'x' }] }).success).toBe(false);
  });
});
