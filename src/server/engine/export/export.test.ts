import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../../test/fixtures/mini-dataset';
import { ExportEnvelopeDTO } from '@/domain/schemas/dtos';

import { buildIndex } from '../dataset-index';
import { toCenterDetail, toEquipmentRow, toProfessionalRow } from '../projections';
import {
  CENTER_COLUMNS,
  EQUIPMENT_COLUMNS,
  PROFESSIONAL_COLUMNS,
  centersToCsv,
  equipmentsToCsv,
  professionalsToCsv,
} from './columns';
import { toExportJson } from './json';

const index = buildIndex(miniDataset);

function need<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('valor ausente');
  return value;
}

const lines = (csv: string) => csv.replace('﻿', '').split('\r\n').filter(Boolean);

describe('colunas exatamente como a SPEC §15, na ordem', () => {
  it('centers', () => {
    expect(CENTER_COLUMNS.map((c) => c.header)).toEqual([
      'ID',
      'Nome',
      'Sigla',
      'Instituição',
      'Tipo',
      'Natureza',
      'Pilares',
      'Região',
      'UF',
      'Cidade',
      'Endereço',
      'Modalidades',
      'Tipos de acesso',
      'Nº profissionais',
      'Unidades de equipamento',
      'E-mail',
      'Telefone',
      'Site',
      'Instagram',
      'Membro verificado',
      'Ano de adesão',
    ]);
  });

  it('professionals', () => {
    expect(PROFESSIONAL_COLUMNS.map((c) => c.header)).toEqual([
      'ID',
      'Nome',
      'Titulação',
      'Profissão',
      'Especialidades',
      'Centros (Nome — Papel)',
      'Lattes',
      'ORCID',
    ]);
  });

  it('equipments', () => {
    expect(EQUIPMENT_COLUMNS.map((c) => c.header)).toEqual([
      'ID',
      'Equipamento',
      'Fabricante',
      'Modalidades',
      'Quantidade',
      'ANVISA',
      'Finalidade',
      'Centro',
      'Cidade',
      'UF',
    ]);
  });
});

describe('CSV de centros', () => {
  const c1 = need(toCenterDetail(index, 'c1'));
  const [header, row] = lines(centersToCsv([c1]));

  it('usa rótulos (não códigos), "Sim"/"Não" e listas com " | "', () => {
    const cells = need(row).split(';');
    const col = (h: string) => cells[CENTER_COLUMNS.findIndex((c) => c.header === h)];
    expect(col('Tipo')).toBe('Acadêmico/Público');
    expect(col('Natureza')).toBe('Público');
    expect(col('Pilares')).toBe('Assistência clínica | Pesquisa científica | Ensino / Capacitação');
    expect(col('Região')).toBe('Nordeste');
    expect(col('UF')).toBe('PE');
    expect(col('Modalidades')).toBe('ETCC / tDCS | EMT / rTMS');
    expect(col('Tipos de acesso')).toBe('SUS | Projetos de pesquisa (gratuito)');
    expect(col('Membro verificado')).toBe('Sim');
    expect(col('Ano de adesão')).toBe('2019');
    expect(col('Nº profissionais')).toBe('3');
    expect(col('Telefone')).toBe(''); // opcional ausente → vazio
    expect(col('Sigla')).toBe('LANA');
  });

  it('centro não verificado sai como "Não"; cabeçalho tem 21 colunas', () => {
    const c2 = need(toCenterDetail(index, 'c2'));
    const cells = need(lines(centersToCsv([c2]))[1]).split(';');
    expect(cells[CENTER_COLUMNS.findIndex((c) => c.header === 'Membro verificado')]).toBe('Não');
    expect(need(header).split(';')).toHaveLength(21);
  });

  it('centro sem opcionais exporta strings vazias nas colunas opcionais', () => {
    const c1 = need(toCenterDetail(index, 'c1'));
    const bare = {
      ...c1,
      acronym: undefined,
      address: undefined,
      joinedYear: undefined,
      isVerifiedMember: false,
      contact: {},
    };
    const cells = need(lines(centersToCsv([bare]))[1]).split(';');
    const col = (h: string) => cells[CENTER_COLUMNS.findIndex((c) => c.header === h)];
    expect(col('Sigla')).toBe('');
    expect(col('Endereço')).toBe('');
    expect(col('E-mail')).toBe('');
    expect(col('Telefone')).toBe('');
    expect(col('Site')).toBe('');
    expect(col('Instagram')).toBe('');
    expect(col('Ano de adesão')).toBe('');
    expect(col('Membro verificado')).toBe('Não');
  });

  it('sem centros: só o cabeçalho', () => {
    expect(lines(centersToCsv([]))).toHaveLength(1);
  });
});

describe('CSV de profissionais e equipamentos', () => {
  it('profissional: "Nome do centro — Papel" juntos por " | "', () => {
    const row = need(toProfessionalRow(index, 'p2', ['c1', 'c2']));
    const cells = need(lines(professionalsToCsv([row]))[1]).split(';');
    expect(
      cells[PROFESSIONAL_COLUMNS.findIndex((c) => c.header === 'Centros (Nome — Papel)')],
    ).toBe(
      'Laboratório de Neuromodulação e Reabilitação — Pesquisador | Clínica NeuroSP — Clínico Associado',
    );
    expect(cells[PROFESSIONAL_COLUMNS.findIndex((c) => c.header === 'Titulação')]).toBe('Mestre');
  });

  it('profissional sem Lattes/ORCID: campos vazios', () => {
    const row = need(toProfessionalRow(index, 'p9', ['c6']));
    const cells = need(lines(professionalsToCsv([row]))[1]).split(';');
    expect(cells.slice(-2)).toEqual(['', '']);
  });

  it('equipamento com quantity 0: rótulos de ANVISA e finalidade, e o centro', () => {
    const row = need(toEquipmentRow(index, 'e4'));
    const cells = need(lines(equipmentsToCsv([row]))[1]).split(';');
    const col = (h: string) => cells[EQUIPMENT_COLUMNS.findIndex((c) => c.header === h)];
    expect(col('Quantidade')).toBe('0');
    expect(col('ANVISA')).toBe('Não registrado');
    expect(col('Finalidade')).toBe('Clínico');
    expect(col('Modalidades')).toBe('iTBS/cTBS');
    expect(col('Cidade')).toBe('Campinas');
    expect(col('UF')).toBe('SP');
  });

  it('equipamento multimodal e dupla finalidade são juntados com " | "', () => {
    const row = need(toEquipmentRow(index, 'e6'));
    const cells = need(lines(equipmentsToCsv([row]))[1]).split(';');
    expect(cells[EQUIPMENT_COLUMNS.findIndex((c) => c.header === 'Finalidade')]).toBe(
      'Clínico | Pesquisa',
    );
  });
});

describe('injeção de fórmula nos dados reais', () => {
  it("um nome que começa com '=' sai com prefixo '", () => {
    const row = need(toEquipmentRow(index, 'e1'));
    const evil = { ...row, name: '=HYPERLINK("http://evil";"x")' };
    expect(equipmentsToCsv([evil])).toContain('"\'=HYPERLINK(""http://evil"";""x"")"');
  });
});

describe('toExportJson', () => {
  const c1 = need(toCenterDetail(index, 'c1'));
  const envelope = toExportJson({
    generatedAt: '2026-11-12T12:00:00.000Z',
    filters: { states: ['PE'] },
    tab: 'centers',
    items: [c1],
  });

  it('passa no schema do envelope, com total === items.length', () => {
    expect(ExportEnvelopeDTO.safeParse(envelope).success).toBe(true);
    expect(envelope.total).toBe(envelope.items.length);
    expect(envelope).toMatchObject({ tab: 'centers', filters: { states: ['PE'] }, total: 1 });
  });

  it('na aba centers o item é o CenterDetailDTO completo', () => {
    expect(envelope.items[0]).toHaveProperty('team');
    expect(envelope.items[0]).toHaveProperty('services');
  });

  it('o envelope é serializável e vazio é válido', () => {
    expect(() => JSON.stringify(envelope)).not.toThrow();
    const empty = toExportJson({ generatedAt: 'x', filters: {}, tab: 'equipments', items: [] });
    expect(empty.total).toBe(0);
    expect(ExportEnvelopeDTO.safeParse(empty).success).toBe(true);
  });
});
