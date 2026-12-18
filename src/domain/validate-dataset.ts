import type { NapenDataset } from './schemas/entities';
import { isConditionId } from './taxonomy/conditions';
import { ufByIbgeCode } from './taxonomy/uf';

/**
 * Forma única de problema de dados, para o mock e para a planilha (SPEC §4.1).
 * Os códigos `INVALID_CELL`, `MISSING_COLUMN` e `MUNICIPALITY_NOT_FOUND` só são gerados
 * pelo parser da planilha (T36); ficam definidos aqui para o tipo ser único.
 */
export type DatasetIssueCode =
  | 'DUPLICATE_ID'
  | 'DUPLICATE_AFFILIATION'
  | 'DANGLING_REF'
  | 'ORPHAN_PROFESSIONAL'
  | 'UNKNOWN_CONDITION'
  | 'FUTURE_JOINED_YEAR'
  | 'IBGE_UF_MISMATCH'
  | 'INVALID_CELL'
  | 'MISSING_COLUMN'
  | 'MUNICIPALITY_NOT_FOUND';

export type DatasetIssueEntity =
  'centers' | 'professionals' | 'affiliations' | 'equipments' | 'services';

export interface DatasetIssue {
  code: DatasetIssueCode;
  entity: DatasetIssueEntity;
  id?: string;
  /** Aba da planilha (só preenchida pelo parser da planilha). */
  sheet?: string;
  /** Linha na planilha, 1-based como na tela (cabeçalho = 1). */
  sheetRow?: number;
  column?: string;
  detail: string;
}

/**
 * Invariantes do dataset (SPEC §4.1). Devolve UMA issue por violação; dataset válido → `[]`.
 * Pura: não altera a entrada. `now` é injetável para testar `joinedYear` no futuro.
 */
export function validateDataset(ds: NapenDataset, now: Date = new Date()): DatasetIssue[] {
  const issues: DatasetIssue[] = [];
  const add = (issue: DatasetIssue): void => {
    issues.push(issue);
  };

  // 1. Ids únicos em cada coleção.
  const checkUniqueIds = (
    entity: 'centers' | 'professionals' | 'equipments' | 'services',
  ): void => {
    const seen = new Set<string>();
    for (const item of ds[entity]) {
      if (seen.has(item.id)) {
        add({
          code: 'DUPLICATE_ID',
          entity,
          id: item.id,
          detail: `id duplicado em ${entity}: ${item.id}`,
        });
      }
      seen.add(item.id);
    }
  };
  checkUniqueIds('centers');
  checkUniqueIds('professionals');
  checkUniqueIds('equipments');
  checkUniqueIds('services');

  const centerIds = new Set(ds.centers.map((c) => c.id));
  const professionalIds = new Set(ds.professionals.map((p) => p.id));

  // 1 (cont.) e 2. Vínculo único por (centro, profissional) e referências existentes.
  const seenPairs = new Set<string>();
  const affiliated = new Set<string>();
  for (const a of ds.affiliations) {
    const pairId = `${a.centerId}:${a.professionalId}`;
    if (seenPairs.has(pairId)) {
      add({
        code: 'DUPLICATE_AFFILIATION',
        entity: 'affiliations',
        id: pairId,
        detail: `vínculo duplicado entre o centro ${a.centerId} e o profissional ${a.professionalId}`,
      });
    }
    seenPairs.add(pairId);

    if (!centerIds.has(a.centerId)) {
      add({
        code: 'DANGLING_REF',
        entity: 'affiliations',
        id: pairId,
        detail: `centerId inexistente: ${a.centerId}`,
      });
    }
    if (!professionalIds.has(a.professionalId)) {
      add({
        code: 'DANGLING_REF',
        entity: 'affiliations',
        id: pairId,
        detail: `professionalId inexistente: ${a.professionalId}`,
      });
    }
    // Só vínculos com centro existente contam para a regra 3.
    if (centerIds.has(a.centerId)) affiliated.add(a.professionalId);
  }

  for (const e of ds.equipments) {
    if (!centerIds.has(e.centerId)) {
      add({
        code: 'DANGLING_REF',
        entity: 'equipments',
        id: e.id,
        detail: `centerId inexistente: ${e.centerId}`,
      });
    }
  }

  for (const s of ds.services) {
    if (!centerIds.has(s.centerId)) {
      add({
        code: 'DANGLING_REF',
        entity: 'services',
        id: s.id,
        detail: `centerId inexistente: ${s.centerId}`,
      });
    }
    const unknown = s.conditionIds.filter((id) => !isConditionId(id));
    if (unknown.length > 0) {
      add({
        code: 'UNKNOWN_CONDITION',
        entity: 'services',
        id: s.id,
        detail: `conditionIds fora da taxonomia: ${unknown.join(', ')}`,
      });
    }
  }

  // 3. Todo profissional tem ao menos 1 vínculo.
  for (const p of ds.professionals) {
    if (!affiliated.has(p.id)) {
      add({
        code: 'ORPHAN_PROFESSIONAL',
        entity: 'professionals',
        id: p.id,
        detail: 'profissional sem nenhum vínculo',
      });
    }
  }

  // 4 e 5. Ano de entrada e coerência do código IBGE com a UF.
  const currentYear = now.getUTCFullYear();
  for (const c of ds.centers) {
    if (c.joinedYear !== undefined && c.joinedYear > currentYear) {
      add({
        code: 'FUTURE_JOINED_YEAR',
        entity: 'centers',
        id: c.id,
        detail: `joinedYear ${c.joinedYear} é posterior a ${currentYear}`,
      });
    }
    if (c.conditionIds !== undefined) {
      const unknown = c.conditionIds.filter((id) => !isConditionId(id));
      if (unknown.length > 0) {
        add({
          code: 'UNKNOWN_CONDITION',
          entity: 'centers',
          id: c.id,
          detail: `conditionIds fora da taxonomia: ${unknown.join(', ')}`,
        });
      }
    }
    const uf = ufByIbgeCode(Number(c.location.cityIbgeCode.slice(0, 2)));
    if (uf !== c.location.stateCode) {
      add({
        code: 'IBGE_UF_MISMATCH',
        entity: 'centers',
        id: c.id,
        detail: `cityIbgeCode ${c.location.cityIbgeCode} pertence a ${uf ?? 'UF desconhecida'}, mas stateCode é ${c.location.stateCode}`,
      });
    }
  }

  return issues;
}
