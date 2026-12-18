import type { Center, NapenDataset } from '@/domain/schemas/entities';
import type {
  AccessType,
  AgeGroup,
  CenterType,
  LegalNature,
  Modality,
  Pillar,
  Profession,
  ServiceStatus,
  UF,
} from '@/domain/schemas/enums';
import { CONDITIONS } from '@/domain/taxonomy/conditions';
import { normalizeText } from '@/domain/text';
import type { DatasetIssue } from '@/domain/validate-dataset';
import type {
  MunicipalityCoordsResolver,
  MunicipalityResolver,
} from '@/server/reference/municipios';

import {
  isBlank,
  parseBoolean,
  parseInstagram,
  parseInteger,
  parseList,
  parseUF,
  parseWebsite,
} from './cell-parsers';
import type { SheetTab } from './ISheetSource';

// Parser oficial da planilha do III Censo NAPeN (Google Forms, 1 aba única, 65 colunas).
// Aplica: filtro de consentimento, deduplicação por CNPJ/(nome+UF+município) mantendo a resposta
// mais recente, coalesce das 27 colunas de município, resolução IBGE e redação LGPD na origem.

export const FORMS_DEFAULT_TAB_NAME = 'Respostas ao formulário 1';

export interface FormsParseOptions {
  modifiedAt: string;
  now?: Date;
  resolveCoords?: MunicipalityCoordsResolver;
}

export interface FormsParseResult {
  dataset: NapenDataset;
  issues: DatasetIssue[];
}

const normalizeHeader = (raw: string): string =>
  normalizeText(raw)
    .replace(/[?"'“”():,–—-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Detecta se uma aba tem o cabeçalho do formulário do III Censo NAPeN. */
export function isFormsTab(tab: SheetTab): boolean {
  const headers = tab.header.map(normalizeHeader);
  const hasServiceName = headers.some((h) => h === 'nome do servico');
  const hasState = headers.some(
    (h) => h.includes('qual estado fica o servico') || h === 'estado' || h === 'uf',
  );
  return hasServiceName && hasState;
}

interface ColumnMap {
  timestamp: number;
  consent: number;
  serviceName: number;
  acronym: number;
  cnpj: number;
  organization: number;
  respondedBefore: number;
  isNapenMember: number;
  joinedYear: number;
  linkedToIes: number;
  iesName: number;
  state: number;
  municipalityCols: number[];
  address: number;
  cep: number;
  activities: number;
  management: number;
  status: number;
  startedYear: number;
  share: number;
  ageGroups: number;
  accessTypes: number;
  modalities: number;
  applicatorsCount: number;
  equipmentCount: number;
  professions: number;
  conditions: number;
  website: number;
  instagram: number;
  phone: number;
  publicEmail: number;
  publicOnMap: number;
}

function locateColumns(header: readonly string[]): ColumnMap {
  const norm = header.map(normalizeHeader);
  const findExactOrIncludes = (predicates: readonly ((h: string) => boolean)[]): number => {
    for (const pred of predicates) {
      const idx = norm.findIndex(pred);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const municipalityCols: number[] = [];
  norm.forEach((h, idx) => {
    if (h.startsWith('em qual municipio') || h === 'municipio') municipalityCols.push(idx);
  });

  return {
    timestamp: findExactOrIncludes([(h) => h.includes('carimbo de data')]),
    consent: findExactOrIncludes([(h) => h.includes('concorda em participar')]),
    serviceName: findExactOrIncludes([(h) => h === 'nome do servico']),
    acronym: findExactOrIncludes([(h) => h.startsWith('sigla do servico')]),
    cnpj: findExactOrIncludes([(h) => h === 'cnpj do servico']),
    organization: findExactOrIncludes([(h) => h.includes('como o servico esta organizado')]),
    respondedBefore: findExactOrIncludes([(h) => h.includes('edicao anterior do censo')]),
    isNapenMember: findExactOrIncludes([(h) => h.includes('faz parte da rede napen')]),
    joinedYear: findExactOrIncludes([(h) => h.includes('ano o servico aderiu')]),
    linkedToIes: findExactOrIncludes([(h) => h.includes('ligado a alguma instituicao de ensino')]),
    iesName: findExactOrIncludes([(h) => h.includes('qual a instituicao de ensino')]),
    state: findExactOrIncludes([(h) => h.includes('em qual estado fica o servico')]),
    municipalityCols,
    address: findExactOrIncludes([(h) => h.startsWith('endereco do servico')]),
    cep: findExactOrIncludes([(h) => h.startsWith('cep do servico')]),
    activities: findExactOrIncludes([(h) => h.includes('que atividades o servico realiza')]),
    management: findExactOrIncludes([(h) => h.includes('como e a gestao do servico')]),
    status: findExactOrIncludes([(h) => h.includes('situacao atual do servico')]),
    startedYear: findExactOrIncludes([(h) => h.includes('comecou a oferecer neuromodulacao')]),
    share: findExactOrIncludes([(h) => h.includes('proporcao dos atendimentos')]),
    ageGroups: findExactOrIncludes([(h) => h.includes('faixas etarias')]),
    accessTypes: findExactOrIncludes([(h) => h.includes('acesso ao atendimento')]),
    modalities: findExactOrIncludes([(h) => h.includes('quais tecnicas de neuromodulacao')]),
    applicatorsCount: findExactOrIncludes([(h) => h.includes('quantas pessoas aplicam')]),
    equipmentCount: findExactOrIncludes([(h) => h.includes('quantos equipamentos')]),
    professions: findExactOrIncludes([(h) => h.includes('quais profissoes aplicam')]),
    conditions: findExactOrIncludes([(h) => h.includes('em quais condicoes o servico usa')]),
    website: findExactOrIncludes([(h) => h === 'site do servico']),
    instagram: findExactOrIncludes([(h) => h === 'instagram do servico']),
    phone: findExactOrIncludes([(h) => h.includes('whatsapp ou telefone')]),
    publicEmail: findExactOrIncludes([(h) => h.includes('e mail de contato do servico para o publico')]),
    publicOnMap: findExactOrIncludes([(h) => h.includes('apareca no mapa publico')]),
  };
}

const cell = (cells: readonly string[], idx: number): string =>
  idx >= 0 && idx < cells.length ? (cells[idx] ?? '').trim() : '';

function parseTimestampMs(raw: string): number {
  if (isBlank(raw)) return 0;
  // Formato Google Forms pt-BR: DD/MM/AAAA HH:MM:SS
  const br = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (br) {
    const [, d, m, y, hh = '0', mm = '0', ss = '0'] = br;
    const ms = Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
    if (Number.isFinite(ms)) return ms;
  }
  const iso = Date.parse(raw);
  return Number.isFinite(iso) ? iso : 0;
}

function parseUfFlexible(raw: string): UF | undefined {
  if (isBlank(raw)) return undefined;
  const direct = parseUF(raw);
  if (direct.ok) return direct.value;
  const codeMatch = raw.toUpperCase().match(/\b([A-Z]{2})\b/);
  if (codeMatch?.[1]) {
    const byCode = parseUF(codeMatch[1]);
    if (byCode.ok) return byCode.value;
  }
  return undefined;
}

function mapCenterType(raw: string): CenterType {
  const s = normalizeText(raw);
  if (s.includes('hospital')) return 'HOSPITAL';
  if (
    s.includes('universidad') ||
    s.includes('academic') ||
    s.includes('laborat') ||
    s.includes('ensino') ||
    s.includes('instituicao publica') ||
    s.includes('ies')
  ) {
    return 'PUBLIC_ACADEMIC';
  }
  if (s.includes('hub') || s.includes('inovacao') || s.includes('centro de pesquisa')) {
    return 'INNOVATION_HUB';
  }
  return 'PRIVATE_CLINIC';
}

function mapLegalNature(raw: string): LegalNature {
  const s = normalizeText(raw);
  if (s.includes('misto') || s.includes('parceria') || s.includes('hibrid')) return 'MISTO';
  if (s.includes('filantrop') || s.includes('ong') || s.includes('terceiro setor')) {
    return 'FILANTROPICO';
  }
  if (s.includes('public') || s.includes('sus') || s.includes('federal') || s.includes('estadual')) {
    return 'PUBLICO';
  }
  return 'PRIVADO';
}

function mapStatus(raw: string): ServiceStatus {
  const s = normalizeText(raw);
  if (s.includes('implanta') || s.includes('planej') || s.includes('estrutur')) {
    return 'EM_IMPLANTACAO';
  }
  if (s.includes('pausad') || s.includes('inativ') || s.includes('suspens') || s.includes('encerr')) {
    return 'PAUSADO';
  }
  return 'ATIVO';
}

function mapPillars(raw: string): Pillar[] {
  const set = new Set<Pillar>();
  for (const item of parseList(raw)) {
    const s = normalizeText(item);
    if (s.includes('assist')) set.add('ASSISTENCIA');
    else if (s.includes('pesquis')) set.add('PESQUISA');
    else if (s.includes('ensin') || s.includes('capacit') || s.includes('formac')) set.add('ENSINO');
    else if (s.includes('extens')) set.add('EXTENSAO');
    else if (s.includes('inovac')) set.add('INOVACAO');
  }
  return [...set];
}

function mapAccessTypes(raw: string): AccessType[] {
  const set = new Set<AccessType>();
  for (const item of parseList(raw)) {
    const s = normalizeText(item);
    if (s.includes('sus')) set.add('SUS_GRATUITO');
    else if (s.includes('pesquis') || s.includes('voluntar')) set.add('PESQUISA_VOLUNTARIOS');
    else if (s.includes('particular')) set.add('PARTICULAR');
    else if (s.includes('conven') || s.includes('plano')) set.add('CONVENIO');
    else if (s.includes('filantrop') || s.includes('gratuit')) set.add('FILANTROPICO_GRATUITO');
  }
  return [...set];
}

function mapModalities(raw: string): Modality[] {
  const set = new Set<Modality>();
  for (const item of parseList(raw)) {
    const s = normalizeText(item);
    if (s.includes('hd-tdcs') || s.includes('hd tdcs')) set.add('HD-tDCS');
    else if (s.includes('tdcs') || s.includes('etcc')) set.add('tDCS');
    else if (s.includes('itbs') || s.includes('ctbs')) set.add('iTBS_cTBS');
    else if (s.includes('neuronaveg')) set.add('Navigated_TMS');
    else if (s.includes('rtms') || s.includes('emt') || s === 'tms') set.add('rTMS');
    else if (s.includes('tacs') || s.includes('etca')) set.add('tACS');
    else if (s.includes('trns') || s.includes('etra')) set.add('tRNS');
    else if (s.includes('vns') || s.includes('vago')) set.add('taVNS');
    else if (s.includes('periferic') || s.includes('funcional') || s === 'fes') set.add('FES');
    else if (s.includes('tsdcs')) set.add('tsDCS');
    else if (s.includes('lifu') || s.includes('tfus')) set.add('LIFU_tFUS');
    else if (s.includes('neurofeedback') || s.includes('qeeg')) set.add('Neurofeedback_EEG');
    else if (s.includes('fnirs')) set.add('fNIRS');
    else if (s.includes('outr')) set.add('OUTRA');
  }
  return [...set];
}

function mapProfessions(raw: string): Profession[] {
  const set = new Set<Profession>();
  for (const item of parseList(raw)) {
    const s = normalizeText(item);
    if (s.includes('fisioterap')) set.add('Fisioterapeuta');
    else if (s.includes('medicin') || s.includes('medic')) set.add('Médico');
    else if (s.includes('psicolog')) set.add('Psicólogo');
    else if (s.includes('fonoaudiolog')) set.add('Fonoaudiólogo');
    else if (s.includes('terapia ocupacional') || s.includes('terapeuta ocupacional')) {
      set.add('Terapeuta Ocupacional');
    } else if (s.includes('enferm')) set.add('Enfermeiro');
    else if (s.includes('educacao fisica') || s.includes('educador fisico')) {
      set.add('Educador Físico');
    } else if (s.includes('biomed') || s.includes('neurocient')) {
      set.add('Biomédico/Neurocientista');
    } else if (s.includes('engenh')) set.add('Engenheiro');
    else if (s.includes('outr')) set.add('Outra');
  }
  return [...set];
}

function mapAgeGroups(raw: string): AgeGroup[] {
  const set = new Set<AgeGroup>();
  for (const item of parseList(raw)) {
    const s = normalizeText(item);
    if (s.includes('crianc')) set.add('CRIANCAS');
    else if (s.includes('adolesc')) set.add('ADOLESCENTES');
    else if (s.includes('adult')) set.add('ADULTOS');
    else if (s.includes('idos')) set.add('IDOSOS');
  }
  return [...set];
}

function mapConditions(raw: string): string[] {
  const set = new Set<string>();
  const validIds = new Set(CONDITIONS.map((c) => c.id));
  for (const item of parseList(raw)) {
    const s = normalizeText(item);
    if (s.includes('avc') || s.includes('vascular cerebral')) set.add('avc');
    else if (s.includes('dor cronica')) set.add('dor-cronica');
    else if (s.includes('fibromialgia')) set.add('fibromialgia');
    else if (s.includes('dor neuropatica')) set.add('dor-neuropatica');
    else if (s.includes('migranea') || s.includes('enxaqueca')) set.add('migranea');
    else if (s.includes('depressao refrataria')) set.add('depressao-refrataria');
    else if (s.includes('depressao')) set.add('depressao');
    else if (s.includes('parkinson')) set.add('parkinson');
    else if (s.includes('autis') || s.includes('tea')) set.add('tea');
    else if (s.includes('lesao medular')) set.add('lesao-medular');
    else if (s.includes('paralisia cerebral')) set.add('paralisia-cerebral');
    else if (s.includes('ansiedade')) set.add('ansiedade');
    else if (s.includes('tce') || s.includes('cranioencefalic')) set.add('tce');
    else if (s.includes('zumbido') || s.includes('tinnitus')) set.add('zumbido');
    else if (s.includes('afasia')) set.add('afasia');
    else if (s.includes('disfagia')) set.add('disfagia');
    else if (s.includes('declinio cognitivo') || s.includes('demenc')) {
      set.add('declinio-cognitivo');
    } else if (s.includes('alzheimer')) set.add('alzheimer');
    else if (s.includes('esclerose multipla')) set.add('esclerose-multipla');
    else if (s.includes('toc') || s.includes('obsessivo')) set.add('toc');
    else if (s.includes('esquizofrenia')) set.add('esquizofrenia');
    else if (s.includes('dependencia quimica')) set.add('dependencia-quimica');
    else if (s.includes('tdah')) set.add('tdah');
    else if (s.includes('outr')) set.add('outra-condicao');
    else if (validIds.has(s)) set.add(s);
  }
  return [...set];
}

function parseOptionalInt(raw: string): number | undefined {
  if (isBlank(raw)) return undefined;
  const digits = raw.match(/\d+/);
  if (!digits) return undefined;
  const res = parseInteger(digits[0]);
  return res.ok ? res.value : undefined;
}

function parseOptionalEmail(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (trimmed === '') return undefined;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : undefined;
}

function cleanCnpj(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length === 14 ? digits : '';
}

/** Converte a aba de respostas do Google Forms (III Censo NAPeN) em `NapenDataset` com LGPD. */
export function formsToDataset(
  tab: SheetTab,
  resolveMunicipality: MunicipalityResolver,
  options: FormsParseOptions,
): FormsParseResult {
  const issues: DatasetIssue[] = [];
  const cols = locateColumns(tab.header);
  const currentYear = (options.now ?? new Date()).getUTCFullYear();

  interface CandidateRow {
    rowNumber: number;
    timestampMs: number;
    dedupKey: string;
    center: Center;
  }

  const candidates: CandidateRow[] = [];

  for (const row of tab.rows) {
    if (row.cells.every((c) => isBlank(c))) continue;

    // 1. Consentimento obrigatório (LGPD)
    if (cols.consent >= 0) {
      const consent = parseBoolean(cell(row.cells, cols.consent));
      if (!consent.ok || !consent.value) continue;
    }

    const rawName = cell(row.cells, cols.serviceName);
    const rawUf = cell(row.cells, cols.state);
    const uf = parseUfFlexible(rawUf);

    if (uf === undefined) {
      issues.push({
        code: 'INVALID_CELL',
        entity: 'centers',
        sheet: tab.name,
        sheetRow: row.rowNumber,
        column: 'Em qual estado fica o serviço?',
        detail: `UF inválida ou ausente: "${rawUf}"`,
      });
      continue;
    }

    // 2. Coalesce das 27 colunas de município
    let city = '';
    for (const colIdx of cols.municipalityCols) {
      const val = cell(row.cells, colIdx);
      if (val !== '') {
        city = val;
        break;
      }
    }

    const ibge = city !== '' ? resolveMunicipality(city, uf) : undefined;
    if (ibge === undefined) {
      issues.push({
        code: 'MUNICIPALITY_NOT_FOUND',
        entity: 'centers',
        sheet: tab.name,
        sheetRow: row.rowNumber,
        column: 'Em qual município?',
        detail: `Município "${city || '(vazio)'}" não encontrado em ${uf}.`,
      });
      continue;
    }

    // 3. Chave de deduplicação (CNPJ em memória, nunca exportado)
    const cnpj = cleanCnpj(cell(row.cells, cols.cnpj));
    const dedupKey =
      cnpj !== ''
        ? `cnpj:${cnpj}`
        : `name:${normalizeText(rawName || `row-${row.rowNumber}`)}|${uf}|${normalizeText(city)}`;

    const timestampMs = parseTimestampMs(cell(row.cells, cols.timestamp));
    const updatedAt = timestampMs > 0 ? new Date(timestampMs).toISOString() : options.modifiedAt;

    // 4. Autorização de mapa público (LGPD)
    const authRes = parseBoolean(cell(row.cells, cols.publicOnMap));
    const publicOnMap = authRes.ok ? authRes.value : false;

    const memberRes = parseBoolean(cell(row.cells, cols.isNapenMember));
    const isVerifiedMember = memberRes.ok ? memberRes.value : false;

    const respondedBeforeRes = parseBoolean(cell(row.cells, cols.respondedBefore));
    const linkedToIesRes = parseBoolean(cell(row.cells, cols.linkedToIes));

    const rawJoinedYear = parseOptionalInt(cell(row.cells, cols.joinedYear));
    const joinedYear =
      rawJoinedYear !== undefined && rawJoinedYear >= 2015 && rawJoinedYear <= currentYear
        ? rawJoinedYear
        : undefined;

    const rawStartedYear = parseOptionalInt(cell(row.cells, cols.startedYear));
    const startedYear =
      rawStartedYear !== undefined && rawStartedYear >= 1980 && rawStartedYear <= currentYear
        ? rawStartedYear
        : undefined;

    const applicatorsCount = parseOptionalInt(cell(row.cells, cols.applicatorsCount)) ?? 0;
    const equipmentCount = parseOptionalInt(cell(row.cells, cols.equipmentCount)) ?? 0;

    // Contato público (somente quando publicOnMap === true)
    const contact: Center['contact'] = {};
    if (publicOnMap) {
      const email = parseOptionalEmail(cell(row.cells, cols.publicEmail));
      if (email) contact.email = email;
      const phone = cell(row.cells, cols.phone);
      if (phone) contact.phone = phone;
      const siteRaw = cell(row.cells, cols.website);
      if (siteRaw) {
        const parsedSite = parseWebsite(siteRaw);
        if (parsedSite.ok) contact.website = parsedSite.value;
      }
      const instaRaw = cell(row.cells, cols.instagram);
      if (instaRaw) {
        const parsedInsta = parseInstagram(instaRaw);
        if (parsedInsta.ok) contact.instagram = parsedInsta.value;
      }
    }

    const iesName = cell(row.cells, cols.iesName);
    const acronym = cell(row.cells, cols.acronym);
    const address = cell(row.cells, cols.address);
    const cep = cell(row.cells, cols.cep);
    const share = cell(row.cells, cols.share);

    const center: Center = {
      id: `censo-${row.rowNumber}`,
      name: publicOnMap ? rawName || `Serviço ${city}/${uf}` : 'Serviço não público (Censo)',
      ...(publicOnMap && acronym !== '' ? { acronym } : {}),
      institutionName: publicOnMap
        ? iesName || rawName || `Serviço em ${city}/${uf}`
        : 'Não divulgado',
      type: mapCenterType(cell(row.cells, cols.organization)),
      legalNature: mapLegalNature(cell(row.cells, cols.management)),
      declaredPillars: mapPillars(cell(row.cells, cols.activities)),
      location: {
        ...(publicOnMap && address !== '' ? { address } : {}),
        ...(publicOnMap && cep !== '' ? { cep } : {}),
        city,
        cityIbgeCode: ibge,
        stateCode: uf,
      },
      contact,
      isVerifiedMember,
      publicOnMap,
      ...(joinedYear !== undefined ? { joinedYear } : {}),
      applicatorsCount,
      equipmentCount,
      modalities: mapModalities(cell(row.cells, cols.modalities)),
      professions: mapProfessions(cell(row.cells, cols.professions)),
      conditionIds: mapConditions(cell(row.cells, cols.conditions)),
      accessTypes: mapAccessTypes(cell(row.cells, cols.accessTypes)),
      ageGroups: mapAgeGroups(cell(row.cells, cols.ageGroups)),
      status: mapStatus(cell(row.cells, cols.status)),
      ...(startedYear !== undefined ? { startedYear } : {}),
      ...(share !== '' ? { neuromodulationShare: share } : {}),
      ...(respondedBeforeRes.ok ? { respondedBefore: respondedBeforeRes.value } : {}),
      ...(linkedToIesRes.ok ? { linkedToIes: linkedToIesRes.value } : {}),
      updatedAt,
    };

    candidates.push({ rowNumber: row.rowNumber, timestampMs, dedupKey, center });
  }

  // 5. Deduplicação: resposta mais recente vence (empate → última linha da planilha)
  candidates.sort((a, b) => b.timestampMs - a.timestampMs || b.rowNumber - a.rowNumber);
  const seenKeys = new Set<string>();
  const centers: Center[] = [];
  for (const item of candidates) {
    if (seenKeys.has(item.dedupKey)) continue;
    seenKeys.add(item.dedupKey);
    centers.push(item.center);
  }

  // Reordena por número de linha original para determinismo
  centers.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));

  // 6. Fallback de coordenadas por município IBGE (apenas para serviços autorizados pela LGPD)
  if (options.resolveCoords) {
    const seenInCity = new Map<string, number>();
    const round4 = (n: number) => Math.round(n * 10_000) / 10_000;
    const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

    for (const center of centers) {
      if (center.publicOnMap !== true || center.location.coordinates !== undefined) continue;
      const base = options.resolveCoords(center.location.cityIbgeCode);
      if (!base) continue;

      const idx = seenInCity.get(center.location.cityIbgeCode) ?? 0;
      seenInCity.set(center.location.cityIbgeCode, idx + 1);

      if (idx === 0) {
        center.location.coordinates = { lat: base.lat, lng: base.lng };
      } else {
        const radius = 0.012 * Math.sqrt(idx);
        const angle = idx * 2.4;
        center.location.coordinates = {
          lat: clamp(round4(base.lat + radius * Math.sin(angle)), -33.9, 5.9),
          lng: clamp(round4(base.lng + radius * Math.cos(angle)), -73.9, -28.1),
        };
      }
    }
  }

  return {
    dataset: {
      centers,
      professionals: [],
      affiliations: [],
      equipments: [],
      services: [],
    },
    issues,
  };
}
