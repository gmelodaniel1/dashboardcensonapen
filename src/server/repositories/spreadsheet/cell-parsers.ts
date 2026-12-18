import {
  AcademicTitle,
  AccessType,
  AffiliationRole,
  AnvisaStatus,
  CenterType,
  EquipmentPurpose,
  LegalNature,
  Modality,
  Pillar,
  Profession,
  UF,
} from '@/domain/schemas/enums';
import { CONDITIONS } from '@/domain/taxonomy/conditions';
import {
  ACADEMIC_TITLE_LABELS,
  ACCESS_TYPE_LABELS,
  AFFILIATION_ROLE_LABELS,
  ANVISA_STATUS_LABELS,
  CENTER_TYPE_LABELS,
  EQUIPMENT_PURPOSE_LABELS,
  LEGAL_NATURE_LABELS,
  MODALITY_LABELS,
  PILLAR_LABELS,
  PROFESSION_LABELS,
  UF_LABELS,
} from '@/domain/taxonomy/labels';
import { normalizeText } from '@/domain/text';

// Parsers de célula da planilha (SPEC §16A.2). Todos recebem o texto FORMATADO da célula e
// devolvem `{ ok, value }` ou `{ ok: false, reason }`; nenhum lança. Células vazias são tratadas
// por quem chama (`rows-to-dataset`), conforme a obrigatoriedade da coluna.

export type CellResult<T> = { ok: true; value: T } | { ok: false; reason: string };

const ok = <T>(value: T): CellResult<T> => ({ ok: true, value });
const fail = (reason: string): CellResult<never> => ({ ok: false, reason });

export const isBlank = (raw: string): boolean => raw.trim() === '';

export const parseText = (raw: string): CellResult<string> => ok(raw.trim());

/** Itens separados por vírgula ou ponto e vírgula; itens vazios são ignorados. */
export function parseList(raw: string): string[] {
  return raw
    .split(/[,;]/)
    .map((item) => item.trim())
    .filter((item) => item !== '');
}

const TRUE_WORDS = new Set(['sim', 's', 'true', '1', 'verdadeiro', 'v']);
const FALSE_WORDS = new Set(['nao', 'n', 'false', '0', 'falso', 'f']);

export function parseBoolean(raw: string): CellResult<boolean> {
  const key = normalizeText(raw);
  if (TRUE_WORDS.has(key)) return ok(true);
  if (FALSE_WORDS.has(key)) return ok(false);
  return fail(`"${raw.trim()}" não é um valor Sim/Não (use Sim, Não, S, N, true, false, 1 ou 0)`);
}

export function parseNumber(raw: string): CellResult<number> {
  const text = raw.trim();
  if (!/^[+-]?\d+([.,]\d+)?$/.test(text)) return fail(`"${text}" não é um número`);
  return ok(Number(text.replace(',', '.')));
}

export function parseInteger(raw: string): CellResult<number> {
  const result = parseNumber(raw);
  if (!result.ok) return result;
  return Number.isInteger(result.value) ? result : fail(`"${raw.trim()}" não é um número inteiro`);
}

function buildLookup<T extends string>(
  entries: readonly (readonly [string, T])[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  // O primeiro que chega vence: quem monta a lista põe códigos e rótulos antes dos apelidos.
  for (const [key, value] of entries) {
    const normalized = normalizeText(key);
    if (normalized !== '' && !map.has(normalized)) map.set(normalized, value);
  }
  return map;
}

/** Enum por código, rótulo pt-BR ou apelido (sem diferenciar acento nem caixa). */
export function enumParser<T extends string>(
  options: readonly T[],
  labels: Readonly<Record<T, string>>,
  aliases: Readonly<Record<string, T>> = {},
): (raw: string) => CellResult<T> {
  const lookup = buildLookup<T>([
    ...options.map((value): [string, T] => [value, value]),
    ...options.map((value): [string, T] => [labels[value], value]),
    ...Object.entries(aliases),
  ]);
  const accepted = options.map((value) => labels[value]).join(', ');
  return (raw) => {
    const value = lookup.get(normalizeText(raw));
    return value === undefined
      ? fail(`"${raw.trim()}" não é válido. Aceitos: ${accepted}`)
      : ok(value);
  };
}

/** Lista de enums: cada item pelo `parseItem`, sem repetidos, na ordem de entrada. */
export function listParser<T extends string>(
  parseItem: (raw: string) => CellResult<T>,
): (raw: string) => CellResult<T[]> {
  return (raw) => {
    const values: T[] = [];
    for (const item of parseList(raw)) {
      const result = parseItem(item);
      if (!result.ok) return result;
      if (!values.includes(result.value)) values.push(result.value);
    }
    return ok(values);
  };
}

export const parseUF = enumParser(UF.options, UF_LABELS);
export const parseCenterType = enumParser(CenterType.options, CENTER_TYPE_LABELS);
export const parseLegalNature = enumParser(LegalNature.options, LEGAL_NATURE_LABELS);
export const parsePillar = enumParser(Pillar.options, PILLAR_LABELS);
export const parseAcademicTitle = enumParser(AcademicTitle.options, ACADEMIC_TITLE_LABELS);
export const parseProfession = enumParser(Profession.options, PROFESSION_LABELS, {
  Biomédico: 'Biomédico/Neurocientista',
  Neurocientista: 'Biomédico/Neurocientista',
});
export const parseAffiliationRole = enumParser(AffiliationRole.options, AFFILIATION_ROLE_LABELS);
export const parseAnvisaStatus = enumParser(AnvisaStatus.options, ANVISA_STATUS_LABELS);

export const parsePillars = listParser(parsePillar);
export const parseAccessTypes = listParser(
  enumParser(AccessType.options, ACCESS_TYPE_LABELS, {
    SUS: 'SUS_GRATUITO',
  }),
);
export const parsePurposes = listParser(
  enumParser(EquipmentPurpose.options, EQUIPMENT_PURPOSE_LABELS, {
    Clinica: 'CLINICAL',
    Pesquisa: 'RESEARCH',
  }),
);

/** Apelidos comuns das modalidades (SPEC §16A.2). */
export const MODALITY_ALIASES: Readonly<Record<string, Modality>> = {
  ETCC: 'tDCS',
  EMTr: 'rTMS',
  EMT: 'rTMS',
  tVNS: 'taVNS',
  Neurofeedback: 'Neurofeedback_EEG',
  qEEG: 'Neurofeedback_EEG',
  'TMS navegada': 'Navigated_TMS',
};
export const parseModalities = listParser(
  enumParser(Modality.options, MODALITY_LABELS, MODALITY_ALIASES),
);

const CONDITION_LOOKUP = buildLookup<string>([
  ...CONDITIONS.map((c): [string, string] => [c.id, c.id]),
  ...CONDITIONS.map((c): [string, string] => [c.label, c.id]),
  ...CONDITIONS.flatMap((c) => c.aliases.map((alias): [string, string] => [alias, c.id])),
]);

/** Condições por id, rótulo ou alias → ids da taxonomia (sem repetidos). */
export const parseConditionIds = listParser<string>((raw) => {
  const id = CONDITION_LOOKUP.get(normalizeText(raw));
  return id === undefined ? fail(`condição "${raw.trim()}" não existe na taxonomia`) : ok(id);
});

const OFFSET_RE = /(Z|[+-]\d{2}:?\d{2})$/i;
const ISO_UTC_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/;
const BR_DATE_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/;
const BRASILIA_OFFSET_HOURS = 3;

/** ISO 8601 em UTC (mantido como veio), ISO com deslocamento, ou `dd/mm/aaaa [hh:mm[:ss]]` (Brasília). */
export function parseDateTime(raw: string): CellResult<string> {
  const text = raw.trim();
  if (ISO_UTC_RE.test(text) && !Number.isNaN(Date.parse(text))) return ok(text);

  const br = BR_DATE_RE.exec(text);
  if (br) {
    const [, d, m, y, hh = '0', mm = '0', ss = '0'] = br;
    const [day, month, year, hour, minute, second] = [d, m, y, hh, mm, ss].map(Number) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const date = new Date(
      Date.UTC(year, month - 1, day, hour + BRASILIA_OFFSET_HOURS, minute, second),
    );
    const real = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
    const consistent =
      real.getUTCDate() === day &&
      real.getUTCMonth() === month - 1 &&
      hour < 24 &&
      minute < 60 &&
      second < 60;
    return consistent ? ok(date.toISOString()) : fail(`"${text}" não é uma data válida`);
  }

  if (/^\d{4}-\d{2}-\d{2}T/.test(text) && OFFSET_RE.test(text)) {
    const time = Date.parse(text);
    if (!Number.isNaN(time)) return ok(new Date(time).toISOString());
  }
  return fail(`"${text}" não é uma data válida (use 2026-10-01T12:00:00Z ou 01/10/2026 09:30)`);
}

export function parseWebsite(raw: string): CellResult<string> {
  const text = raw.trim();
  return ok(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);
}

export function parseInstagram(raw: string): CellResult<string> {
  const text = raw.trim();
  const fromUrl = /instagram\.com\/([\w.]+)/i.exec(text);
  const user = (fromUrl?.[1] ?? text).replace(/^@/, '');
  return ok(`@${user}`);
}
