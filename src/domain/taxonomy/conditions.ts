import { ConditionGroupId } from '../schemas/enums';

// Taxonomia fechada de condições clínicas, em dois níveis: grupo → condição (SPEC §5.2, D7).
// Os rótulos dos grupos ficam em `labels.ts` (CONDITION_GROUP_LABELS).

export interface Condition {
  readonly id: string;
  readonly label: string;
  readonly group: ConditionGroupId;
  /** Sinônimos que entram na busca (SPEC §7.4). */
  readonly aliases: readonly string[];
}

const c = (
  id: string,
  label: string,
  group: ConditionGroupId,
  aliases: readonly string[] = [],
): Condition => ({ id, label, group, aliases });

/** Os grupos, na ordem do enum. */
export const CONDITION_GROUPS: readonly ConditionGroupId[] = ConditionGroupId.options;

export const CONDITIONS: readonly Condition[] = [
  // Reabilitação neurofuncional
  c('avc', 'AVC', 'REABILITACAO_NEUROFUNCIONAL', ['acidente vascular cerebral', 'AVE']),
  c('lesao-medular', 'Lesão medular', 'REABILITACAO_NEUROFUNCIONAL', ['trauma raquimedular']),
  c('parkinson', 'Doença de Parkinson', 'REABILITACAO_NEUROFUNCIONAL', ['parkinsonismo']),
  c('esclerose-multipla', 'Esclerose múltipla', 'REABILITACAO_NEUROFUNCIONAL', ['EM']),
  c('tce', 'Traumatismo cranioencefálico', 'REABILITACAO_NEUROFUNCIONAL', [
    'TCE',
    'trauma craniano',
  ]),
  // Saúde mental
  c('depressao', 'Depressão', 'SAUDE_MENTAL', ['depressão maior', 'transtorno depressivo']),
  c('depressao-refrataria', 'Depressão refratária', 'SAUDE_MENTAL', [
    'depressão resistente ao tratamento',
  ]),
  c('ansiedade', 'Transtornos de ansiedade', 'SAUDE_MENTAL', ['ansiedade generalizada']),
  c('toc', 'Transtorno obsessivo-compulsivo', 'SAUDE_MENTAL', ['TOC']),
  c('esquizofrenia', 'Esquizofrenia', 'SAUDE_MENTAL', ['psicose', 'alucinações auditivas']),
  c('dependencia-quimica', 'Dependência química', 'SAUDE_MENTAL', [
    'uso de substâncias',
    'tabagismo',
    'craving',
  ]),
  // Dor crônica
  c('dor-cronica', 'Dor crônica', 'DOR_CRONICA', ['dor persistente']),
  c('fibromialgia', 'Fibromialgia', 'DOR_CRONICA'),
  c('dor-neuropatica', 'Dor neuropática', 'DOR_CRONICA', ['neuralgia']),
  c('migranea', 'Migrânea', 'DOR_CRONICA', ['enxaqueca']),
  // Neuropediatria
  c('tea', 'Transtorno do espectro autista', 'NEUROPEDIATRIA', ['TEA', 'autismo']),
  c('paralisia-cerebral', 'Paralisia cerebral', 'NEUROPEDIATRIA', ['PC']),
  c('tdah', 'TDAH', 'NEUROPEDIATRIA', [
    'transtorno de déficit de atenção e hiperatividade',
    'déficit de atenção',
  ]),
  // Comunicação e deglutição
  c('afasia', 'Afasia', 'COMUNICACAO_DEGLUTICAO', ['distúrbio de linguagem']),
  c('disfagia', 'Disfagia', 'COMUNICACAO_DEGLUTICAO', ['dificuldade de deglutição']),
  c('zumbido', 'Zumbido', 'COMUNICACAO_DEGLUTICAO', ['tinnitus']),
  // Cognição e envelhecimento
  c('declinio-cognitivo', 'Declínio cognitivo / Demências', 'COGNICAO_ENVELHECIMENTO', [
    'demências',
    'declínio cognitivo',
  ]),
  c('alzheimer', 'Doença de Alzheimer', 'COGNICAO_ENVELHECIMENTO', ['demência']),
  c('dcl', 'Comprometimento cognitivo leve', 'COGNICAO_ENVELHECIMENTO', ['DCL']),
  c('outra-condicao', 'Outra condição', 'REABILITACAO_NEUROFUNCIONAL', ['outra']),
];

const BY_ID: ReadonlyMap<string, Condition> = new Map(CONDITIONS.map((x) => [x.id, x]));

export function getCondition(id: string): Condition | undefined {
  return BY_ID.get(id);
}

export function isConditionId(id: string): boolean {
  return BY_ID.has(id);
}

/** Condições do grupo, na ordem declarada. */
export function conditionsOf(group: ConditionGroupId): Condition[] {
  return CONDITIONS.filter((x) => x.group === group);
}
