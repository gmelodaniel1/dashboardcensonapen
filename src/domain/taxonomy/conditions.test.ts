import { describe, expect, it } from 'vitest';

import { ConditionGroupId } from '../schemas/enums';
import { CONDITION_GROUP_LABELS } from './labels';
import {
  CONDITION_GROUPS,
  CONDITIONS,
  conditionsOf,
  getCondition,
  isConditionId,
} from './conditions';

// SPEC §5.2
const EXPECTED: Record<string, string[]> = {
  REABILITACAO_NEUROFUNCIONAL: [
    'avc',
    'lesao-medular',
    'parkinson',
    'esclerose-multipla',
    'tce',
    'outra-condicao',
  ],
  SAUDE_MENTAL: [
    'depressao',
    'depressao-refrataria',
    'ansiedade',
    'toc',
    'esquizofrenia',
    'dependencia-quimica',
  ],
  DOR_CRONICA: ['dor-cronica', 'fibromialgia', 'dor-neuropatica', 'migranea'],
  NEUROPEDIATRIA: ['tea', 'paralisia-cerebral', 'tdah'],
  COMUNICACAO_DEGLUTICAO: ['afasia', 'disfagia', 'zumbido'],
  COGNICAO_ENVELHECIMENTO: ['declinio-cognitivo', 'alzheimer', 'dcl'],
};

describe('taxonomia de condições', () => {
  it('tem os 25 ids do III Censo, cada um no grupo correto', () => {
    expect(CONDITIONS).toHaveLength(25);
    for (const [group, ids] of Object.entries(EXPECTED)) {
      for (const id of ids) {
        expect(getCondition(id)?.group, id).toBe(group);
      }
    }
  });

  it('não repete ids e todo grupo tem ao menos 1 condição', () => {
    const ids = CONDITIONS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const group of ConditionGroupId.options) {
      expect(conditionsOf(group).length, group).toBeGreaterThan(0);
    }
  });

  it('CONDITION_GROUPS segue a ordem do enum e todo grupo tem rótulo', () => {
    expect([...CONDITION_GROUPS]).toEqual([...ConditionGroupId.options]);
    for (const group of CONDITION_GROUPS) {
      expect(CONDITION_GROUP_LABELS[group].length).toBeGreaterThan(0);
    }
  });

  it('conditionsOf devolve as condições do grupo na ordem declarada', () => {
    expect(conditionsOf('DOR_CRONICA').map((c) => c.id)).toEqual([
      'dor-cronica',
      'fibromialgia',
      'dor-neuropatica',
      'migranea',
    ]);
  });

  it('isConditionId reconhece só os ids da taxonomia', () => {
    expect(isConditionId('avc')).toBe(true);
    expect(isConditionId('xyz')).toBe(false);
    expect(isConditionId('')).toBe(false);
  });

  it('getCondition devolve rótulo e aliases; id desconhecido dá undefined', () => {
    const avc = getCondition('avc');
    expect(avc?.label).toBe('AVC');
    expect(avc?.aliases).toContain('acidente vascular cerebral');
    expect(avc?.aliases).toContain('AVE');
    expect(getCondition('xyz')).toBeUndefined();
  });

  it('toda condição tem rótulo não vazio', () => {
    expect(CONDITIONS.every((c) => c.label.trim().length > 0)).toBe(true);
  });
});
