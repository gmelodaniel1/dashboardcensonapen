import { describe, expect, it } from 'vitest';

import {
  AreaStatsDTO,
  CenterDetailDTO,
  CenterMarkerDTO,
  CenterSummaryDTO,
  DashboardKpisDTO,
  DashboardViewDTO,
  DatasetVersionDTO,
  EquipmentRowDTO,
  FacetsDTO,
  MapDTO,
  Paginated,
  ProfessionalRowDTO,
  TaxonomyDTO,
} from './dtos';
import { Modality, UF } from './enums';

// ── exemplos válidos ──────────────────────────────────────────────────────────

const summary = {
  id: 'c1',
  name: 'Laboratório de Neuromodulação',
  acronym: 'LANA',
  institutionName: 'Universidade Federal de Pernambuco',
  type: 'PUBLIC_ACADEMIC',
  legalNature: 'PUBLICO',
  city: 'Recife',
  stateCode: 'PE',
  macroRegion: 'Nordeste',
  pillars: ['PESQUISA'],
  modalities: ['tDCS'],
  accessTypes: ['SUS_GRATUITO'],
  professionalsCount: 4,
  equipmentUnits: 3,
  isVerifiedMember: true,
};

const marker = {
  id: 'c1',
  name: 'Laboratório',
  institutionName: 'UFPE',
  city: 'Recife',
  cityIbgeCode: '2611606',
  stateCode: 'PE',
  type: 'PUBLIC_ACADEMIC',
  lat: -8.05,
  lng: -34.95,
  modalities: ['tDCS'],
};

const detail = {
  ...summary,
  address: 'Av. Prof. Moraes Rego, 1235',
  coordinates: { lat: -8.05, lng: -34.95 },
  contact: { email: 'contato@lana.example.br' },
  joinedYear: 2020,
  updatedAt: '2026-01-15T10:00:00Z',
  team: [
    {
      professionalId: 'p1',
      fullName: 'Ana Souza',
      title: 'Doutor',
      profession: 'Médico',
      role: 'Coordenador',
      specialties: ['Neurologia'],
    },
  ],
  equipments: [
    {
      id: 'e1',
      name: 'Estimulador X',
      manufacturer: 'Fabricante',
      modalities: ['tDCS'],
      quantity: 2,
      anvisaStatus: 'REGISTRADO',
      purposes: ['CLINICAL'],
    },
  ],
  services: [
    {
      id: 's1',
      name: 'Reabilitação pós-AVC',
      pillar: 'ASSISTENCIA',
      modalitiesUsed: ['tDCS'],
      accessTypes: ['SUS_GRATUITO'],
      conditions: [{ id: 'avc', label: 'AVC' }],
    },
  ],
};

const kpis = {
  centers: {
    total: 120,
    publicTotal: 100,
    byLegalNature: { PUBLICO: 60, PRIVADO: 48, FILANTROPICO: 12, MISTO: 0 },
  },
  professionals: { total: 300, withLattesOrOrcid: 210 },
  equipment: { units: 250, distinctModels: 87 },
  coverage: { states: 14, totalStates: 27, cities: 32 },
};

const option = (value: string) => ({ value, count: 1, selected: false });

const facets = {
  regions: [option('Sul')],
  states: [option('PE')],
  types: [option('HOSPITAL')],
  natures: [option('PUBLICO')],
  pillars: [option('ENSINO')],
  modalities: [option('rTMS')],
  conditions: [{ ...option('avc'), group: 'REABILITACAO_NEUROFUNCIONAL' }],
  conditionGroups: [{ group: 'REABILITACAO_NEUROFUNCIONAL', count: 1 }],
  access: [option('SUS_GRATUITO')],
  professions: [option('Médico')],
  ageGroups: [option('ADULTOS')],
  statuses: [option('ATIVO')],
  verified: { count: 5, selected: false },
};

const area = { centers: 1, professionals: 2, equipmentUnits: 3 };

const mapState = (uf: string) => ({
  ...area,
  uf,
  byLegalNature: { PUBLICO: 1, PRIVADO: 0, FILANTROPICO: 0, MISTO: 0 },
  topModalities: ['tDCS', 'rTMS'],
  shareOfNationalCenters: 0.5,
});

const map = {
  national: area,
  states: UF.options.map(mapState),
  focus: null,
  markers: [marker],
  centersWithoutCoordinates: 0,
};

const view = {
  meta: {
    generatedAt: '2026-11-12T10:00:00Z',
    datasetVersion: 'abc123',
    dataUpdatedAt: '2026-11-12T09:00:00Z',
    dataStale: false,
    appliedFilters: { states: ['PE'] },
    activeFilterCount: 1,
    scopeCounts: { centers: 1, professionals: 4, equipments: 3 },
  },
  kpis,
  facets,
  charts: {
    byRegion: [{ region: 'Nordeste', count: 1 }],
    byState: [{ uf: 'PE', count: 1 }],
    modalityRanking: [{ modality: 'tDCS', centers: 1, units: 3 }],
    byPillar: [{ pillar: 'PESQUISA', count: 1 }],
    byAccess: [{ access: 'SUS_GRATUITO', count: 1 }],
  },
  map,
};

const taxonomy = {
  labels: {
    regions: {
      Norte: 'Norte',
      Nordeste: 'Nordeste',
      'Centro-Oeste': 'Centro-Oeste',
      Sudeste: 'Sudeste',
      Sul: 'Sul',
    },
    types: {
      PUBLIC_ACADEMIC: 'Acadêmico/Público',
      PRIVATE_CLINIC: 'Clínica privada',
      HOSPITAL: 'Hospital',
      INNOVATION_HUB: 'Hub de inovação',
    },
    natures: { PUBLICO: 'Público', PRIVADO: 'Privado', FILANTROPICO: 'Filantrópico', MISTO: 'Misto' },
    pillars: {
      ASSISTENCIA: 'Assistência clínica',
      PESQUISA: 'Pesquisa científica',
      ENSINO: 'Ensino / Capacitação',
      EXTENSAO: 'Extensão universitária',
      INOVACAO: 'Inovação',
    },
    access: {
      SUS_GRATUITO: 'SUS',
      PESQUISA_VOLUNTARIOS: 'Projetos de pesquisa (gratuito)',
      PARTICULAR: 'Particular',
      CONVENIO: 'Convênio / Plano de saúde',
      FILANTROPICO_GRATUITO: 'Filantrópico / Gratuito',
    },
    modalities: Object.fromEntries(Modality.options.map((m) => [m, m])),
    professions: {
      Fisioterapeuta: 'Fisioterapia',
      Médico: 'Medicina',
      Psicólogo: 'Psicologia',
      Fonoaudiólogo: 'Fonoaudiologia',
      'Terapeuta Ocupacional': 'Terapia Ocupacional',
      Enfermeiro: 'Enfermagem',
      'Educador Físico': 'Educação Física',
      'Biomédico/Neurocientista': 'Biomedicina / Neurociência',
      Engenheiro: 'Engenharia',
      Outra: 'Outra',
    },
    ageGroups: {
      CRIANCAS: 'Crianças (0 a 11 anos)',
      ADOLESCENTES: 'Adolescentes (12 a 17 anos)',
      ADULTOS: 'Adultos (18 a 59 anos)',
      IDOSOS: 'Idosos (60 anos ou mais)',
    },
    statuses: {
      ATIVO: 'Em funcionamento',
      EM_IMPLANTACAO: 'Em implantação',
      PAUSADO: 'Pausado / Inativo',
    },
  },
  ufs: [{ code: 'PE', name: 'Pernambuco', region: 'Nordeste' }],
  conditionGroups: [
    {
      id: 'REABILITACAO_NEUROFUNCIONAL',
      label: 'Reabilitação neurofuncional',
      conditions: [{ id: 'avc', label: 'AVC' }],
    },
  ],
};

/** Copia `base` aplicando `patch` (merge raso). */
const with_ = (base: object, patch: Record<string, unknown>) => ({ ...base, ...patch });

describe('DTOs: um exemplo válido passa no parse', () => {
  it.each([
    ['CenterSummaryDTO', CenterSummaryDTO, summary],
    ['CenterMarkerDTO', CenterMarkerDTO, marker],
    ['CenterDetailDTO', CenterDetailDTO, detail],
    [
      'ProfessionalRowDTO',
      ProfessionalRowDTO,
      {
        id: 'p1',
        fullName: 'Ana Souza',
        title: 'Doutor',
        profession: 'Médico',
        specialties: [],
        centers: [{ id: 'c1', name: 'Centro', stateCode: 'PE', role: 'Coordenador' }],
      },
    ],
    [
      'EquipmentRowDTO',
      EquipmentRowDTO,
      {
        ...detail.equipments[0],
        center: { id: 'c1', name: 'Centro', city: 'Recife', stateCode: 'PE' },
      },
    ],
    ['DashboardKpisDTO', DashboardKpisDTO, kpis],
    ['FacetsDTO', FacetsDTO, facets],
    ['AreaStatsDTO', AreaStatsDTO, area],
    ['MapDTO', MapDTO, map],
    ['DashboardViewDTO', DashboardViewDTO, view],
    ['TaxonomyDTO', TaxonomyDTO, taxonomy],
    [
      'DatasetVersionDTO',
      DatasetVersionDTO,
      { version: 'abc', updatedAt: '2026-11-12T09:00:00Z', dataStale: false },
    ],
  ])('%s', (_name, schema, example) => {
    const result = schema.safeParse(example);
    expect(result.success, result.success ? '' : JSON.stringify(result.error.issues)).toBe(true);
  });
});

describe('DTOs: regras de rejeição', () => {
  it('CenterDetailDTO rejeita team[].role inválido', () => {
    const bad = with_(detail, { team: [{ ...detail.team[0], role: 'Chefe' }] });
    expect(CenterDetailDTO.safeParse(bad).success).toBe(false);
  });

  it('Paginated(CenterSummaryDTO) rejeita item inválido e aceita lista válida', () => {
    const page = Paginated(CenterSummaryDTO);
    const meta = { page: 1, pageSize: 20, total: 1, totalPages: 1 };
    expect(page.safeParse({ items: [summary], ...meta }).success).toBe(true);
    expect(page.safeParse({ items: [{ id: 'x' }], ...meta }).success).toBe(false);
  });

  it('DashboardKpisDTO.coverage.totalStates diferente de 27 é rejeitado', () => {
    const bad = with_(kpis, { coverage: { states: 14, totalStates: 26, cities: 32 } });
    expect(DashboardKpisDTO.safeParse(bad).success).toBe(false);
  });

  it('byLegalNature sem uma das 3 chaves é rejeitado (record exaustivo)', () => {
    const bad = with_(kpis, {
      centers: { total: 1, byLegalNature: { PUBLICO: 1, PRIVADO: 0 } },
    });
    expect(DashboardKpisDTO.safeParse(bad).success).toBe(false);
  });

  it('MapDTO.states com 26 itens é rejeitado', () => {
    expect(MapDTO.safeParse(with_(map, { states: map.states.slice(1) })).success).toBe(false);
  });

  it('MapDTO: topModalities com 4 itens é rejeitado', () => {
    const states = [
      { ...mapState('AC'), topModalities: ['tDCS', 'rTMS', 'tACS', 'tRNS'] },
      ...map.states.slice(1),
    ];
    expect(MapDTO.safeParse(with_(map, { states })).success).toBe(false);
  });

  it('MapDTO: shareOfNationalCenters fora de 0..1 é rejeitado', () => {
    const states = [{ ...mapState('AC'), shareOfNationalCenters: 1.2 }, ...map.states.slice(1)];
    expect(MapDTO.safeParse(with_(map, { states })).success).toBe(false);
  });

  it('MapDTO: focus null é válido; focus com município válido também', () => {
    expect(MapDTO.safeParse(with_(map, { focus: null })).success).toBe(true);
    const focus = {
      uf: 'PE',
      municipalities: [
        {
          ...area,
          ibgeCode: '2611606',
          name: 'Recife',
          centerList: [{ id: 'c1', name: 'Centro', acronym: 'C1' }],
        },
      ],
    };
    expect(MapDTO.safeParse(with_(map, { focus })).success).toBe(true);
    const badFocus = {
      ...focus,
      municipalities: [{ ...focus.municipalities[0], ibgeCode: '123' }],
    };
    expect(MapDTO.safeParse(with_(map, { focus: badFocus })).success).toBe(false);
  });

  it('DashboardViewDTO exige dataStale e scopeCounts em meta', () => {
    const { dataStale: _d, ...metaNoStale } = view.meta;
    expect(DashboardViewDTO.safeParse(with_(view, { meta: metaNoStale })).success).toBe(false);
    const { scopeCounts: _s, ...metaNoScope } = view.meta;
    expect(DashboardViewDTO.safeParse(with_(view, { meta: metaNoScope })).success).toBe(false);
  });

  it('TaxonomyDTO rejeita rótulos com chave faltando', () => {
    const labels = { ...taxonomy.labels, natures: { PUBLICO: 'Público' } };
    expect(TaxonomyDTO.safeParse(with_(taxonomy, { labels })).success).toBe(false);
  });
});

describe('DTOs: não vazam campos internos', () => {
  it('equipamentos e serviços do detalhe não têm centerId; serviços não têm conditionIds', () => {
    const equipmentShape = CenterDetailDTO.shape.equipments.element.shape;
    const serviceShape = CenterDetailDTO.shape.services.element.shape;
    expect(Object.keys(equipmentShape)).not.toContain('centerId');
    expect(Object.keys(serviceShape)).not.toContain('centerId');
    expect(Object.keys(serviceShape)).not.toContain('conditionIds');
  });

  it('EquipmentRowDTO identifica o centro só pelo objeto `center`', () => {
    expect(Object.keys(EquipmentRowDTO.shape)).not.toContain('centerId');
    expect(Object.keys(EquipmentRowDTO.shape)).toContain('center');
  });

  it('descarta campos extras ao fazer parse (ex.: centerId num equipamento do detalhe)', () => {
    const dirty = {
      ...detail,
      equipments: [{ ...detail.equipments[0], centerId: 'c1' }],
    };
    const parsed = CenterDetailDTO.parse(dirty);
    expect(parsed.equipments[0]).not.toHaveProperty('centerId');
  });
});
