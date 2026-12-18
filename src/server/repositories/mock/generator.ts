import 'server-only';

import { fakerPT_BR as faker } from '@faker-js/faker';

import type {
  Center,
  CenterAffiliation,
  Equipment,
  NapenDataset,
  Professional,
  ServiceOffering,
} from '@/domain/schemas/entities';
import {
  type AccessType,
  type AcademicTitle,
  type AffiliationRole,
  AgeGroup,
  type AnvisaStatus,
  type CenterType,
  type EquipmentPurpose,
  type LegalNature,
  MacroRegion,
  Modality,
  Pillar,
  type Profession,
  type ServiceStatus,
  UF,
  ConditionGroupId,
} from '@/domain/schemas/enums';
import { conditionsOf } from '@/domain/taxonomy/conditions';
import { MODALITY_LABELS } from '@/domain/taxonomy/labels';
import { ufInfo, ufsOf } from '@/domain/taxonomy/uf';
import { normalizeText } from '@/domain/text';

import { chance, int, mulberry32, pick, sample, shuffle, weighted, type Rng } from './prng';
import { CITIES, type CitySeed } from './seeds/cities';
import { INSTITUTIONS, type InstitutionSeed } from './seeds/institutions';
import { EQUIPMENT_MODELS, type EquipmentModelSeed } from './seeds/manufacturers';

// Gerador determinístico do dataset mock (SPEC §16, D8–D10, D30).
// Mesma seed → mesmo dataset, em qualquer máquina: PRNG próprio (mulberry32) + faker semeado,
// e nada de `Date.now()`.

export interface GenerateOptions {
  seed: number;
}

// ── parâmetros de distribuição ────────────────────────────────────────────────

const CENTER_COUNT = 80;
const PROFESSIONAL_COUNT = 300;
const MULTI_AFFILIATION_COUNT = 60; // 20% dos profissionais
const MULTI_COORDINATORS = 6; // coordenadores que também atuam como Clínico Associado em outro centro

/** Centros por região (SE 35%, NE 30%, S 15%, CO 10%, N 10% de 80). */
const REGION_QUOTA: Record<MacroRegion, number> = {
  Sudeste: 28,
  Nordeste: 24,
  Sul: 12,
  'Centro-Oeste': 8,
  Norte: 8,
};

/** Peso de cada UF para os centros além do 1º obrigatório, dentro da própria região. */
const UF_WEIGHT: Record<UF, number> = {
  SP: 45,
  MG: 25,
  RJ: 22,
  ES: 8,
  PE: 22,
  BA: 20,
  CE: 18,
  PB: 10,
  RN: 8,
  AL: 6,
  SE: 6,
  MA: 6,
  PI: 4,
  RS: 40,
  PR: 35,
  SC: 25,
  DF: 40,
  GO: 30,
  MT: 15,
  MS: 15,
  PA: 30,
  AM: 30,
  TO: 20,
  RO: 10,
  AC: 4,
  AP: 3,
  RR: 3,
};

/** Quantos centros de cada tipo (45/30/15/10 de 80). */
const TYPE_QUOTA: readonly [CenterType, number][] = [
  ['PUBLIC_ACADEMIC', 36],
  ['PRIVATE_CLINIC', 24],
  ['HOSPITAL', 12],
  ['INNOVATION_HUB', 8],
];

const BASE_DATE_MS = Date.parse('2026-10-01T12:00:00Z');
const DAY_MS = 86_400_000;
const COORD_JITTER = 0.03; // graus

// ── vocabulário fictício ──────────────────────────────────────────────────────

const LAB_THEMES: readonly { name: string; acronym: string }[] = [
  { name: 'Neuromodulação', acronym: 'LNM' },
  { name: 'Estimulação Cerebral', acronym: 'LEC' },
  { name: 'Neurociência Clínica', acronym: 'LNC' },
  { name: 'Reabilitação Neurofuncional', acronym: 'LRN' },
  { name: 'Neuroplasticidade', acronym: 'LNP' },
  { name: 'Neurotecnologia', acronym: 'LNT' },
  { name: 'Neuropsiquiatria Translacional', acronym: 'LNPT' },
  { name: 'Cognição e Estimulação', acronym: 'LCE' },
];
const CLINIC_WORDS = [
  'NeuroVida',
  'Equilíbrio',
  'Cortex',
  'Sinapse',
  'Mente Viva',
  'Neuroclin',
  'Plenitude',
  'Neurocuidar',
  'Esperança',
  'Nova Mente',
];
const HOSPITAL_WORDS = [
  'das Clínicas Neurológicas',
  'de Neurociências',
  'de Reabilitação',
  'Santa Clara',
  'São Lucas',
  'da Mente',
  'Regional de Neurologia',
];
const HUB_WORDS = [
  'NeuroTech',
  'Sinapse Lab',
  'Cortex Hub',
  'Neuro Inova',
  'Brain Works',
  'Neurofuturo',
];
const ENSINO_SERVICES = [
  'Curso de formação em neuromodulação',
  'Residência em neurorreabilitação',
  'Workshop de estimulação não invasiva',
  'Supervisão clínica em neuromodulação',
];
const INOVACAO_SERVICES = [
  'Desenvolvimento de dispositivos de neuromodulação',
  'Validação de protocolos e tecnologia',
  'Prototipagem de interfaces cérebro-máquina',
  'Incubação de projetos em neurotecnologia',
];

const SPECIALTIES: Record<Profession, readonly string[]> = {
  Fisioterapeuta: ['Neurofuncional', 'Reabilitação motora', 'Dor crônica', 'Neuropediatria'],
  Médico: ['Neurologia', 'Psiquiatria', 'Fisiatria', 'Neuromodulação'],
  Psicólogo: ['Neuropsicologia', 'Psicologia clínica', 'Saúde mental'],
  Fonoaudiólogo: ['Disfagia', 'Afasia', 'Linguagem'],
  'Terapeuta Ocupacional': ['Reabilitação de membro superior', 'Neuropediatria', 'Cognição'],
  Enfermeiro: ['Cuidados neurocríticos', 'Reabilitação', 'Saúde mental'],
  'Educador Físico': ['Exercício terapêutico', 'Reabilitação motora', 'Desempenho cognitivo'],
  'Biomédico/Neurocientista': ['Neurofisiologia', 'Eletroencefalografia', 'Neuroimagem'],
  Engenheiro: ['Instrumentação biomédica', 'Processamento de sinais', 'Eletrônica embarcada'],
  Outra: ['Neuromodulação aplicada', 'Pesquisa clínica'],
};

// ── utilidades ────────────────────────────────────────────────────────────────

const padId = (prefix: string, n: number): string => `${prefix}_${String(n).padStart(4, '0')}`;

function slugify(text: string): string {
  return normalizeText(text).replace(/ /g, '-').slice(0, 40).replace(/-+$/, '');
}

const citiesOf = (uf: UF): CitySeed[] => CITIES.filter((c) => c.uf === uf);

function repeat<T>(value: T, times: number): T[] {
  return Array.from({ length: times }, () => value);
}

function inEnumOrder<T extends string>(values: readonly T[], options: readonly T[]): T[] {
  return options.filter((o) => values.includes(o));
}

// ── etapas ────────────────────────────────────────────────────────────────────

/** 80 UFs: 1 por UF + o restante distribuído pelas cotas regionais. Embaralhado. */
function buildUfSlots(rng: Rng): UF[] {
  const slots: UF[] = [...UF.options];
  for (const region of MacroRegion.options) {
    const ufs = ufsOf(region);
    const extra = REGION_QUOTA[region] - ufs.length;
    for (let k = 0; k < extra; k++) {
      slots.push(
        weighted(
          rng,
          ufs.map((value) => ({ value, weight: UF_WEIGHT[value] })),
        ),
      );
    }
  }
  return shuffle(rng, slots);
}

/** Tipos por cota, com 1 centro acadêmico garantido na 1ª vaga de PE (será o LANA). */
function buildTypes(rng: Rng, slots: readonly UF[]): CenterType[] {
  const types = shuffle(
    rng,
    TYPE_QUOTA.flatMap(([type, n]) => repeat(type, n)),
  );
  const lanaIndex = slots.indexOf('PE');
  if (types[lanaIndex] !== 'PUBLIC_ACADEMIC') {
    const swapWith = types.indexOf('PUBLIC_ACADEMIC');
    const current = types[lanaIndex];
    const academic = types[swapWith];
    if (current !== undefined && academic !== undefined) {
      types[lanaIndex] = academic;
      types[swapWith] = current;
    }
  }
  return types;
}

interface CenterDraft {
  center: Center;
  type: CenterType;
  city: CitySeed;
}

function buildCenter(
  rng: Rng,
  index: number,
  uf: UF,
  type: CenterType,
  isLana: boolean,
): CenterDraft {
  let institutionName: string;
  let name: string;
  let acronym: string | undefined;
  let slugSource: string | undefined;
  let city: CitySeed;
  let legalNature: LegalNature;

  if (type === 'PUBLIC_ACADEMIC') {
    const institution: InstitutionSeed = isLana
      ? (INSTITUTIONS.find((i) => i.acronym === 'UFPE') ?? pick(rng, INSTITUTIONS))
      : pick(
          rng,
          INSTITUTIONS.filter((i) => i.uf === uf),
        );
    city =
      CITIES.find((c) => c.name === institution.city && c.uf === institution.uf) ??
      pick(rng, citiesOf(uf));
    institutionName = `${institution.name} (${institution.acronym})`;
    legalNature = 'PUBLICO';
    if (isLana) {
      name = 'Laboratório de Neuromodulação e Reabilitação';
      acronym = 'LANA';
    } else {
      const theme = pick(rng, LAB_THEMES);
      name = `Laboratório de ${theme.name} da ${institution.acronym}`;
      acronym = chance(rng, 0.6) ? `${theme.acronym}-${institution.acronym}` : undefined;
      slugSource = `${theme.acronym} ${institution.acronym}`;
    }
  } else {
    const options = citiesOf(uf);
    city = weighted(
      rng,
      options.map((value) => ({ value, weight: value.capital ? 3 : 1 })),
    );
    if (type === 'PRIVATE_CLINIC') {
      const word = pick(rng, CLINIC_WORDS);
      name = `Clínica ${word} ${city.name}`;
      institutionName = `${word} Saúde Ltda.`;
      legalNature = 'PRIVADO';
    } else if (type === 'HOSPITAL') {
      const word = pick(rng, HOSPITAL_WORDS);
      name = `Hospital ${word} de ${city.name}`;
      legalNature = weighted<LegalNature>(rng, [
        { value: 'PUBLICO', weight: 3 },
        { value: 'PRIVADO', weight: 4 },
        { value: 'FILANTROPICO', weight: 4 },
      ]);
      institutionName =
        legalNature === 'PUBLICO'
          ? `Secretaria de Saúde — ${ufInfo(uf).name}`
          : legalNature === 'FILANTROPICO'
            ? `Fundação Hospitalar de ${city.name}`
            : `Rede de Saúde ${pick(rng, CLINIC_WORDS)} S.A.`;
    } else {
      const word = pick(rng, HUB_WORDS);
      name = `Hub ${word} ${city.name}`;
      legalNature = chance(rng, 0.7) ? 'PRIVADO' : 'PUBLICO';
      institutionName =
        legalNature === 'PUBLICO' ? `Parque Tecnológico de ${city.name}` : `${word} Inovação S.A.`;
    }
  }

  const declared: Pillar[] =
    type === 'PUBLIC_ACADEMIC'
      ? ['PESQUISA', 'ENSINO', ...(chance(rng, 0.4) ? (['ASSISTENCIA'] as const) : [])]
      : type === 'PRIVATE_CLINIC'
        ? ['ASSISTENCIA']
        : type === 'HOSPITAL'
          ? ['ASSISTENCIA', ...(chance(rng, 0.4) ? (['ENSINO'] as const) : [])]
          : ['INOVACAO', ...(chance(rng, 0.5) ? (['PESQUISA'] as const) : [])];

  const slug = slugify(acronym ?? slugSource ?? name);
  // Todo centro nasce com coordenadas; as 3 exceções do dataset são removidas em `generateDataset`.
  const coordinates = {
    lat: Number((city.lat + (rng() * 2 - 1) * COORD_JITTER).toFixed(5)),
    lng: Number((city.lng + (rng() * 2 - 1) * COORD_JITTER).toFixed(5)),
  };

  const center: Center = {
    id: padId('ctr', index + 1),
    name,
    ...(acronym !== undefined ? { acronym } : {}),
    institutionName,
    type,
    legalNature,
    declaredPillars: inEnumOrder(declared, Pillar.options),
    location: {
      address: `${faker.location.street()}, ${int(rng, 1, 2999)}`,
      city: city.name,
      cityIbgeCode: city.ibgeCode,
      stateCode: uf,
      coordinates,
    },
    contact: {
      email: `contato@${slug}.example.br`,
      ...(chance(rng, 0.4) ? { website: `https://${slug}.example.br` } : {}),
      ...(chance(rng, 0.3) ? { instagram: `@${slug.replace(/-/g, '_').slice(0, 29)}` } : {}),
    },
    isVerifiedMember: isLana || chance(rng, 0.7),
    publicOnMap: isLana || chance(rng, 0.85),
    joinedYear: int(rng, 2018, 2026),
    ageGroups: inEnumOrder(sample(rng, AgeGroup.options, int(rng, 1, 4)), AgeGroup.options),
    status: weighted<ServiceStatus>(rng, [
      { value: 'ATIVO', weight: 82 },
      { value: 'EM_IMPLANTACAO', weight: 12 },
      { value: 'PAUSADO', weight: 6 },
    ]),
    updatedAt: new Date(
      BASE_DATE_MS + int(rng, 0, 30) * DAY_MS + int(rng, 0, 23) * 3_600_000,
    ).toISOString(),
  };
  return { center, type, city };
}

/** Sorteia um item ainda não usado (se todos já foram usados, repete). */
function pickUnused(rng: Rng, items: readonly string[], used: Set<string>): string {
  const free = items.filter((x) => !used.has(x));
  const chosen = pick(rng, free.length > 0 ? free : items);
  used.add(chosen);
  return chosen;
}

function pickModels(rng: Rng, n: number): EquipmentModelSeed[] {
  const pool = [...EQUIPMENT_MODELS];
  const out: EquipmentModelSeed[] = [];
  for (let k = 0; k < Math.min(n, pool.length); k++) {
    const model = weighted(
      rng,
      pool.map((value) => ({ value, weight: value.weight })),
    );
    out.push(model);
    pool.splice(pool.indexOf(model), 1);
  }
  return out;
}

function buildEquipments(rng: Rng, drafts: readonly CenterDraft[]): Equipment[][] {
  return drafts.map(({ center, type }) => {
    const count =
      type === 'PUBLIC_ACADEMIC'
        ? int(rng, 2, 5)
        : type === 'INNOVATION_HUB'
          ? int(rng, 2, 3)
          : int(rng, 2, 4);
    return pickModels(rng, count).map((model) => {
      const research = type === 'PUBLIC_ACADEMIC' || type === 'INNOVATION_HUB';
      const purposes = weighted<readonly EquipmentPurpose[]>(
        rng,
        research
          ? [
              { value: ['RESEARCH'], weight: type === 'INNOVATION_HUB' ? 1 : 5 },
              { value: ['CLINICAL', 'RESEARCH'], weight: type === 'INNOVATION_HUB' ? 0 : 3 },
              { value: ['CLINICAL'], weight: type === 'INNOVATION_HUB' ? 0 : 2 },
            ]
          : [
              { value: ['CLINICAL'], weight: 8 },
              { value: ['CLINICAL', 'RESEARCH'], weight: 2 },
            ],
      );
      const anvisaStatus = weighted<AnvisaStatus>(
        rng,
        research
          ? [
              { value: 'USO_PESQUISA', weight: 4 },
              { value: 'REGISTRADO', weight: type === 'INNOVATION_HUB' ? 0 : 4 },
              { value: 'NAO_REGISTRADO', weight: 2 },
              { value: 'NAO_INFORMADO', weight: 1 },
            ]
          : [
              { value: 'REGISTRADO', weight: 7 },
              { value: 'NAO_REGISTRADO', weight: 2 },
              { value: 'NAO_INFORMADO', weight: 1 },
            ],
      );
      return {
        id: '', // preenchido ao final (ids globais sequenciais)
        centerId: center.id,
        name: model.name,
        manufacturer: model.manufacturer,
        modalities: [...model.modalities],
        quantity: int(rng, 1, 6),
        anvisaStatus,
        purposes: [...purposes],
      };
    });
  });
}

const ACCESS_BY_TYPE: Record<CenterType, readonly { value: AccessType[]; weight: number }[]> = {
  PUBLIC_ACADEMIC: [
    { value: ['SUS_GRATUITO'], weight: 6 },
    { value: ['SUS_GRATUITO', 'PESQUISA_VOLUNTARIOS'], weight: 2 },
    { value: ['PARTICULAR'], weight: 2 },
  ],
  PRIVATE_CLINIC: [
    { value: ['PARTICULAR'], weight: 5 },
    { value: ['PARTICULAR', 'CONVENIO'], weight: 4 },
    { value: ['CONVENIO'], weight: 1 },
  ],
  HOSPITAL: [
    { value: ['SUS_GRATUITO'], weight: 4 },
    { value: ['SUS_GRATUITO', 'CONVENIO'], weight: 3 },
    { value: ['PARTICULAR', 'CONVENIO'], weight: 3 },
  ],
  INNOVATION_HUB: [{ value: ['PARTICULAR'], weight: 1 }],
};

function buildServices(
  rng: Rng,
  draft: CenterDraft,
  equipments: readonly Equipment[],
  onlyInnovation: boolean,
): ServiceOffering[] {
  const { center, type } = draft;
  const owned = [...new Set(equipments.filter((e) => e.quantity > 0).flatMap((e) => e.modalities))];
  const count = onlyInnovation ? int(rng, 2, 3) : int(rng, 2, 5);
  const usedNames = new Set<string>();

  return Array.from({ length: count }, (): ServiceOffering => {
    const pillar: Pillar = onlyInnovation
      ? 'INOVACAO'
      : chance(rng, 0.06)
        ? 'ENSINO'
        : pick(rng, center.declaredPillars);

    if (pillar === 'ENSINO' || pillar === 'INOVACAO') {
      return {
        id: '',
        centerId: center.id,
        name: pickUnused(rng, pillar === 'ENSINO' ? ENSINO_SERVICES : INOVACAO_SERVICES, usedNames),
        pillar,
        conditionIds: [],
        modalitiesUsed: [],
        accessTypes: [],
      };
    }

    const group = pick(rng, ConditionGroupId.options);
    const conditions = sample(rng, conditionsOf(group), int(rng, 1, 2));
    const used: Modality[] = sample(rng, owned, int(rng, 1, 2));
    // Parceiros externos de Neurofeedback/fNIRS: exceção rara à regra de "só o que o centro possui".
    if (chance(rng, 0.02)) used.push(pick(rng, ['Neurofeedback_EEG', 'fNIRS'] as const));
    const modalitiesUsed = inEnumOrder(used, Modality.options);

    const firstCondition = conditions[0];
    const rawLabel = firstCondition?.label ?? 'condições neurológicas';
    // Siglas (AVC, TDAH) ficam em maiúsculas; o resto vai para minúsculas no meio da frase.
    const conditionLabel = rawLabel === rawLabel.toUpperCase() ? rawLabel : rawLabel.toLowerCase();
    const firstModality = modalitiesUsed[0];
    const modalityLabel = firstModality ? MODALITY_LABELS[firstModality] : 'Neuromodulação';
    const name =
      pillar === 'PESQUISA'
        ? `Protocolo de pesquisa: ${modalityLabel} em ${conditionLabel}`
        : `${modalityLabel} em ${conditionLabel}`;

    const accessTypes =
      pillar === 'PESQUISA'
        ? (['PESQUISA_VOLUNTARIOS'] as AccessType[])
        : weighted(
            rng,
            ACCESS_BY_TYPE[type].map((o) => ({ value: o.value, weight: o.weight })),
          );

    return {
      id: '',
      centerId: center.id,
      name,
      pillar,
      conditionIds: conditions.map((c) => c.id),
      modalitiesUsed,
      accessTypes: [...accessTypes],
    };
  });
}

const PROFESSION_WEIGHTS: readonly { value: Profession; weight: number }[] = [
  { value: 'Fisioterapeuta', weight: 22 },
  { value: 'Médico', weight: 20 },
  { value: 'Psicólogo', weight: 18 },
  { value: 'Biomédico/Neurocientista', weight: 16 },
  { value: 'Fonoaudiólogo', weight: 8 },
  { value: 'Terapeuta Ocupacional', weight: 8 },
  { value: 'Engenheiro', weight: 8 },
];

function roleFor(rng: Rng, type: CenterType): AffiliationRole {
  const researchWeight = type === 'PUBLIC_ACADEMIC' ? 75 : type === 'INNOVATION_HUB' ? 60 : 20;
  return chance(rng, researchWeight / 100) ? 'Pesquisador' : 'Clínico Associado';
}

function randomDigits(rng: Rng, n: number): string {
  return Array.from({ length: n }, () => int(rng, 0, 9)).join('');
}

function buildProfessional(rng: Rng, index: number, isCoordinator: boolean): Professional {
  const profession = weighted(rng, [...PROFESSION_WEIGHTS]);
  const title = weighted<AcademicTitle>(
    rng,
    isCoordinator
      ? [
          { value: 'Doutor', weight: 6 },
          { value: 'Pós-Doutor', weight: 3 },
          { value: 'Mestre', weight: 1 },
        ]
      : [
          { value: 'Doutor', weight: 35 },
          { value: 'Mestre', weight: 25 },
          { value: 'Especialista', weight: 20 },
          { value: 'Pós-Doutor', weight: 10 },
          { value: 'Graduado', weight: 10 },
        ],
  );
  const specialties = sample(rng, SPECIALTIES[profession], int(rng, 0, 2));
  const withOrcid = chance(rng, 0.5);
  const orcidLast = chance(rng, 0.05) ? 'X' : randomDigits(rng, 1);
  return {
    id: padId('pro', index + 1),
    fullName: `${faker.person.firstName()} ${faker.person.lastName()} ${faker.person.lastName()}`,
    title,
    profession,
    specialties,
    ...(chance(rng, 0.7) ? { lattesUrl: `http://lattes.cnpq.br/${randomDigits(rng, 16)}` } : {}),
    ...(withOrcid
      ? {
          orcid: `${randomDigits(rng, 4)}-${randomDigits(rng, 4)}-${randomDigits(rng, 4)}-${randomDigits(rng, 3)}${orcidLast}`,
        }
      : {}),
  };
}

/** Atribui ids globais sequenciais, na ordem em que os registros foram gerados. */
function withSequentialIds<T extends { id: string }>(prefix: string, items: readonly T[]): T[] {
  return items.map((item, i) => ({ ...item, id: padId(prefix, i + 1) }));
}

// ── API pública ───────────────────────────────────────────────────────────────

export function generateDataset({ seed }: GenerateOptions): NapenDataset {
  faker.seed(seed);
  const rng = mulberry32(seed);

  // 1. Centros
  const slots = buildUfSlots(rng);
  const types = buildTypes(rng, slots);
  const lanaIndex = slots.indexOf('PE');
  const drafts: CenterDraft[] = slots.map((uf, i) =>
    buildCenter(rng, i, uf, types[i] ?? 'PRIVATE_CLINIC', i === lanaIndex),
  );
  const allIndexes = drafts.map((_, i) => i);
  const notLana = allIndexes.filter((i) => i !== lanaIndex);

  // 2. Casos especiais (SPEC §16)
  const withoutCoordinates = new Set(sample(rng, notLana, 3));
  for (const i of withoutCoordinates) {
    const draft = drafts[i];
    if (!draft) continue;
    const { coordinates: _removed, ...location } = draft.center.location;
    draft.center = { ...draft.center, location };
  }
  const clinicIndexes = notLana.filter((i) => drafts[i]?.type === 'PRIVATE_CLINIC');
  const noServicesIndex = pick(rng, clinicIndexes);
  const hubIndexes = notLana.filter((i) => drafts[i]?.type === 'INNOVATION_HUB');
  const innovationOnlyIndex = pick(rng, hubIndexes);

  // 3. Equipamentos (2 com quantity 0)
  const equipmentsByCenter = buildEquipments(rng, drafts);
  for (const i of sample(rng, notLana, 2)) {
    const first = equipmentsByCenter[i]?.[0];
    if (first) first.quantity = 0;
  }

  // 4. Serviços
  const servicesByCenter = drafts.map((draft, i) =>
    i === noServicesIndex
      ? []
      : buildServices(rng, draft, equipmentsByCenter[i] ?? [], i === innovationOnlyIndex),
  );

  // 5. Profissionais e vínculos
  const professionals: Professional[] = [];
  const affiliations: CenterAffiliation[] = [];
  const coordinatorCenter = shuffle(rng, allIndexes);
  const coordinatorsWithExtra = new Set(sample(rng, allIndexes, MULTI_COORDINATORS));
  const othersWithExtra = new Set(
    sample(
      rng,
      Array.from({ length: PROFESSIONAL_COUNT - CENTER_COUNT }, (_, k) => k + CENTER_COUNT),
      MULTI_AFFILIATION_COUNT - MULTI_COORDINATORS,
    ),
  );

  for (let i = 0; i < PROFESSIONAL_COUNT; i++) {
    const isCoordinator = i < CENTER_COUNT;
    const professional = buildProfessional(rng, i, isCoordinator);
    professionals.push(professional);

    const primary = isCoordinator ? (coordinatorCenter[i] ?? 0) : int(rng, 0, CENTER_COUNT - 1);
    const primaryDraft = drafts[primary];
    if (!primaryDraft) continue;
    affiliations.push({
      centerId: primaryDraft.center.id,
      professionalId: professional.id,
      role: isCoordinator ? 'Coordenador' : roleFor(rng, primaryDraft.type),
    });

    if (coordinatorsWithExtra.has(i) || othersWithExtra.has(i)) {
      const extraCount = chance(rng, 0.25) ? 2 : 1;
      for (const j of sample(
        rng,
        allIndexes.filter((x) => x !== primary),
        extraCount,
      )) {
        const extraDraft = drafts[j];
        if (!extraDraft) continue;
        affiliations.push({
          centerId: extraDraft.center.id,
          professionalId: professional.id,
          // Um coordenador nunca é Coordenador de 2 centros: o 2º vínculo é sempre Clínico Associado.
          role: isCoordinator ? 'Clínico Associado' : roleFor(rng, extraDraft.type),
        });
      }
    }
  }

  // 6. Ids sequenciais globais para equipamentos e serviços
  const equipments = withSequentialIds('eqp', equipmentsByCenter.flat());
  const services = withSequentialIds('svc', servicesByCenter.flat());

  return {
    centers: drafts.map((d) => d.center),
    professionals,
    affiliations,
    equipments,
    services,
  };
}
