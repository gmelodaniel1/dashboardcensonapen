import { UF } from '@/domain/schemas/enums';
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
} from '@/domain/taxonomy/labels';
import type { DatasetIssueEntity } from '@/domain/validate-dataset';

import {
  type CellResult,
  parseAcademicTitle,
  parseAccessTypes,
  parseAffiliationRole,
  parseAnvisaStatus,
  parseBoolean,
  parseCenterType,
  parseConditionIds,
  parseDateTime,
  parseInstagram,
  parseInteger,
  parseLegalNature,
  parseList,
  parseModalities,
  parseNumber,
  parsePillar,
  parsePillars,
  parseProfession,
  parsePurposes,
  parseText,
  parseUF,
  parseWebsite,
} from './cell-parsers';

// FONTE ÚNICA do modelo da planilha (SPEC §16A.2): o parser (`rows-to-dataset`), o inverso
// (`dataset-to-rows`), a planilha-modelo (T37) e o guia (T40) leem as colunas daqui.

export interface ColumnSpec {
  /** Cabeçalho canônico (o parser compara sem acento nem caixa, e `_` vale como espaço). */
  name: string;
  /** Caminho do campo dentro da entidade (ex.: `['location', 'city']`). */
  path: readonly string[];
  required: boolean;
  /** Texto da célula → valor. Nunca lança. */
  parse: (raw: string) => CellResult<unknown>;
  /** Valor de uma coluna opcional quando a célula está vazia (padrão: campo ausente). */
  emptyValue?: unknown;
  /** Valor da entidade → texto da célula (o inverso de `parse`, com rótulos pt-BR). */
  format: (value: unknown) => string;
  /** Explicação curta para o LEIA-ME e o guia. */
  hint: string;
  /** Valores aceitos de uma coluna de valor único: vira lista suspensa na planilha-modelo. */
  options?: readonly string[];
}

export type TabKey = 'centers' | 'professionals' | 'affiliations' | 'equipments' | 'services';

export interface TabSpec {
  key: TabKey;
  /** Nome da aba na planilha. */
  sheetName: string;
  entity: DatasetIssueEntity;
  columns: readonly ColumnSpec[];
}

const asText = (value: unknown): string => (typeof value === 'string' ? value : '');
const asNumber = (value: unknown): string => (typeof value === 'number' ? String(value) : '');
const asYesNo = (value: unknown): string => (value === true ? 'Sim' : value === false ? 'Não' : '');
const labelsOf =
  (labels: Readonly<Record<string, string>>) =>
  (value: unknown): string =>
    Array.isArray(value) ? value.map((v) => labels[String(v)] ?? String(v)).join(', ') : '';
const labelOf =
  (labels: Readonly<Record<string, string>>) =>
  (value: unknown): string =>
    typeof value === 'string' ? (labels[value] ?? value) : '';
const listHint = (labels: Readonly<Record<string, string>>): string =>
  Object.values(labels).join(' · ');

const text = (
  name: string,
  path: readonly string[],
  required: boolean,
  hint = 'Texto livre',
): ColumnSpec => ({ name, path, required, parse: parseText, format: asText, hint });

const custom = (
  name: string,
  path: readonly string[],
  required: boolean,
  parse: (raw: string) => CellResult<unknown>,
  format: (value: unknown) => string,
  hint: string,
  emptyValue?: unknown,
): ColumnSpec => ({
  name,
  path,
  required,
  parse,
  format,
  hint,
  ...(emptyValue === undefined ? {} : { emptyValue }),
});

const enumColumn = (
  name: string,
  path: readonly string[],
  required: boolean,
  parse: (raw: string) => CellResult<unknown>,
  labels: Readonly<Record<string, string>>,
): ColumnSpec => ({
  ...custom(name, path, required, parse, labelOf(labels), `Um de: ${listHint(labels)}`),
  options: Object.values(labels),
});

const listColumn = (
  name: string,
  path: readonly string[],
  required: boolean,
  parse: (raw: string) => CellResult<unknown>,
  labels: Readonly<Record<string, string>>,
): ColumnSpec =>
  custom(
    name,
    path,
    required,
    parse,
    labelsOf(labels),
    `Lista separada por vírgula. Valores: ${listHint(labels)}`,
    [],
  );

const CONDITION_LABELS: Readonly<Record<string, string>> = Object.fromEntries(
  CONDITIONS.map((c) => [c.id, c.label]),
);

export const SHEET_TEMPLATE: Readonly<Record<TabKey, TabSpec>> = {
  centers: {
    key: 'centers',
    sheetName: 'Centros',
    entity: 'centers',
    columns: [
      text('id', ['id'], true, 'Identificador único e estável do centro (ex.: c001)'),
      text('nome', ['name'], true),
      text('sigla', ['acronym'], false),
      text('instituicao', ['institutionName'], true, 'Instituição mantenedora'),
      enumColumn('tipo', ['type'], true, parseCenterType, CENTER_TYPE_LABELS),
      enumColumn('natureza_juridica', ['legalNature'], true, parseLegalNature, LEGAL_NATURE_LABELS),
      listColumn('pilares', ['declaredPillars'], false, parsePillars, PILLAR_LABELS),
      text('endereco', ['location', 'address'], true),
      text('municipio', ['location', 'city'], true),
      {
        ...custom(
          'uf',
          ['location', 'stateCode'],
          true,
          parseUF,
          asText,
          'Sigla (PE) ou nome do estado (Pernambuco)',
        ),
        options: UF.options,
      },
      custom(
        'codigo_ibge',
        ['location', 'cityIbgeCode'],
        false,
        parseText,
        asText,
        'Código IBGE do município (7 dígitos). Se vazio, é descoberto pelo município + UF',
      ),
      custom(
        'latitude',
        ['location', 'coordinates', 'lat'],
        false,
        parseNumber,
        asNumber,
        'Número decimal, com ponto ou vírgula (-8,05). Vazio = sem ponto no mapa',
      ),
      custom(
        'longitude',
        ['location', 'coordinates', 'lng'],
        false,
        parseNumber,
        asNumber,
        'Número decimal, com ponto ou vírgula (-34,95). Vazio = sem ponto no mapa',
      ),
      text('email', ['contact', 'email'], true, 'E-mail institucional'),
      text('telefone', ['contact', 'phone'], false),
      custom('site', ['contact', 'website'], false, parseWebsite, asText, 'Endereço do site'),
      custom(
        'instagram',
        ['contact', 'instagram'],
        false,
        parseInstagram,
        asText,
        'Usuário (@lana) ou endereço do perfil',
      ),
      custom(
        'membro_verificado',
        ['isVerifiedMember'],
        true,
        parseBoolean,
        asYesNo,
        'Sim/Não (também S/N, true/false, 1/0)',
      ),
      custom(
        'ano_adesao',
        ['joinedYear'],
        true,
        parseInteger,
        asNumber,
        'Ano em que o centro entrou na rede (2018 ou depois, até o ano atual)',
      ),
      custom(
        'atualizado_em',
        ['updatedAt'],
        false,
        parseDateTime,
        asText,
        'Data/hora da última atualização do cadastro. Vazio = data da última edição da planilha',
      ),
    ],
  },
  professionals: {
    key: 'professionals',
    sheetName: 'Profissionais',
    entity: 'professionals',
    columns: [
      text('id', ['id'], true, 'Identificador único e estável do profissional (ex.: p001)'),
      text('nome_completo', ['fullName'], true),
      enumColumn('titulacao', ['title'], true, parseAcademicTitle, ACADEMIC_TITLE_LABELS),
      enumColumn('profissao', ['profession'], true, parseProfession, PROFESSION_LABELS),
      custom(
        'especialidades',
        ['specialties'],
        false,
        (raw) => ({ ok: true, value: parseList(raw) }),
        (value) => (Array.isArray(value) ? value.join(', ') : ''),
        'Lista separada por vírgula (texto livre)',
        [],
      ),
      text('lattes', ['lattesUrl'], false, 'Endereço do Currículo Lattes (16 dígitos)'),
      text('orcid', ['orcid'], false, 'ORCID no formato 0000-0000-0000-0000'),
    ],
  },
  affiliations: {
    key: 'affiliations',
    sheetName: 'Vinculos',
    entity: 'affiliations',
    columns: [
      text('id_centro', ['centerId'], true, 'id do centro (aba Centros)'),
      text('id_profissional', ['professionalId'], true, 'id do profissional (aba Profissionais)'),
      enumColumn('papel', ['role'], true, parseAffiliationRole, AFFILIATION_ROLE_LABELS),
    ],
  },
  equipments: {
    key: 'equipments',
    sheetName: 'Equipamentos',
    entity: 'equipments',
    columns: [
      text('id', ['id'], true, 'Identificador único e estável do equipamento (ex.: e001)'),
      text('id_centro', ['centerId'], true, 'id do centro (aba Centros)'),
      text('nome', ['name'], true, 'Modelo do equipamento'),
      text('fabricante', ['manufacturer'], true),
      listColumn('modalidades', ['modalities'], true, parseModalities, MODALITY_LABELS),
      custom(
        'quantidade',
        ['quantity'],
        true,
        parseInteger,
        asNumber,
        'Unidades (0 = cadastrado, mas indisponível)',
      ),
      enumColumn('anvisa', ['anvisaStatus'], true, parseAnvisaStatus, ANVISA_STATUS_LABELS),
      listColumn('finalidades', ['purposes'], true, parsePurposes, EQUIPMENT_PURPOSE_LABELS),
    ],
  },
  services: {
    key: 'services',
    sheetName: 'Servicos',
    entity: 'services',
    columns: [
      text('id', ['id'], true, 'Identificador único e estável do serviço (ex.: s001)'),
      text('id_centro', ['centerId'], true, 'id do centro (aba Centros)'),
      text('nome', ['name'], true),
      enumColumn('pilar', ['pillar'], true, parsePillar, PILLAR_LABELS),
      listColumn('condicoes', ['conditionIds'], false, parseConditionIds, CONDITION_LABELS),
      listColumn('modalidades', ['modalitiesUsed'], false, parseModalities, MODALITY_LABELS),
      listColumn('tipos_acesso', ['accessTypes'], false, parseAccessTypes, ACCESS_TYPE_LABELS),
    ],
  },
};

/** As abas na ordem em que aparecem na planilha. */
export const SHEET_TABS: readonly TabSpec[] = [
  SHEET_TEMPLATE.centers,
  SHEET_TEMPLATE.professionals,
  SHEET_TEMPLATE.affiliations,
  SHEET_TEMPLATE.equipments,
  SHEET_TEMPLATE.services,
];

export const SHEET_NAMES: readonly string[] = SHEET_TABS.map((t) => t.sheetName);
