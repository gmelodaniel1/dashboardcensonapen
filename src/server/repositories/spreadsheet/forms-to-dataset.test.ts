import { describe, expect, it } from 'vitest';

import { buildIndex } from '@/server/engine/dataset-index';
import { computeKpis } from '@/server/engine/kpis';
import { computeMap } from '@/server/engine/map';
import { toCenterDetail, toCenterSummary } from '@/server/engine/projections';
import { computeScope } from '@/server/engine/scope';
import { resolveMunicipio, resolveMunicipioCoords } from '@/server/reference/municipios';

import { parseCsvGrid } from './CsvSheetSource';
import { formsToDataset, isFormsTab } from './forms-to-dataset';
import type { SheetTab } from './ISheetSource';

const HEADERS = [
  'Carimbo de data/hora',
  'Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?',
  'Qual é o seu vínculo com o serviço?',
  'Seu e-mail para contato',
  'Nome do serviço',
  'Sigla do serviço (se houver)',
  'O serviço possui CNPJ?',
  'CNPJ do serviço',
  'Número do CNES do serviço (se houver)',
  'Como o serviço está organizado?',
  'Este serviço já respondeu a alguma edição anterior do Censo NAPeN?',
  'O serviço faz parte da Rede NAPeN?',
  'Se faz parte: em que ano o serviço aderiu à Rede NAPeN?',
  'O serviço está ligado a alguma instituição de ensino ou pesquisa?',
  'Se respondeu "Sim": qual a instituição de ensino ou pesquisa?',
  'Em qual estado fica o serviço?',
  'Em qual município?',
  'Em qual município? (PE)',
  'Em qual município? (SP)',
  'Endereço do serviço (rua e número)',
  'CEP do serviço',
  'Que atividades o serviço realiza com neuromodulação não invasiva?',
  'Como é a gestão do serviço?',
  'Qual a situação atual do serviço?',
  'Em que ano o serviço começou a oferecer neuromodulação não invasiva?',
  'Em média, qual a proporção dos atendimentos do serviço que envolve neuromodulação não invasiva?',
  'Que faixas etárias o serviço atende?',
  'Como as pessoas têm acesso ao atendimento ou aos protocolos do serviço?',
  'Quais técnicas de neuromodulação o serviço usa?',
  'Se marcou "Outra": qual técnica?',
  'Quantas pessoas aplicam as técnicas no serviço, incluindo você?',
  'Quantos equipamentos de neuromodulação o serviço tem?',
  'Quais profissões aplicam as técnicas?',
  'Se marcou "Outra": qual profissão?',
  'Em quais condições o serviço usa as técnicas?',
  'Se marcou "Outra": qual condição?',
  'Site do serviço',
  'Instagram do serviço',
  'WhatsApp ou telefone do serviço (com DDD)',
  'E-mail de contato do serviço para o público',
  'Você autoriza que o serviço apareça no mapa público da Rede NAPeN?',
];

function makeRow(overrides: Record<string, string>): string[] {
  return HEADERS.map((h) => overrides[h] ?? '');
}

describe('formsToDataset (III Censo NAPeN)', () => {
  it('detecta a aba do Google Forms, filtra consentimento, deduplica por CNPJ e aplica LGPD', () => {
    const tab: SheetTab = {
      name: 'Respostas ao formulário 1',
      header: HEADERS,
      rows: [
        // 1. Sem consentimento -> descartado
        {
          rowNumber: 2,
          cells: makeRow({
            'Carimbo de data/hora': '10/12/2026 10:00:00',
            'Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?':
              'Não',
            'Nome do serviço': 'Serviço Recusado',
            'Em qual estado fica o serviço?': 'PE',
            'Em qual município? (PE)': 'Recife',
          }),
        },
        // 2. Resposta antiga do mesmo CNPJ -> substituída pela linha 4
        {
          rowNumber: 3,
          cells: makeRow({
            'Carimbo de data/hora': '10/12/2026 11:00:00',
            'Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?':
              'Sim',
            'Nome do serviço': 'LANA Antigo',
            'CNPJ do serviço': '12.345.678/0001-99',
            'Em qual estado fica o serviço?': 'PE',
            'Em qual município? (PE)': 'Recife',
            'Quantas pessoas aplicam as técnicas no serviço, incluindo você?': '2',
            'Quantos equipamentos de neuromodulação o serviço tem?': '1',
            'Você autoriza que o serviço apareça no mapa público da Rede NAPeN?': 'Sim',
          }),
        },
        // 3. Resposta mais recente do mesmo CNPJ (pública)
        {
          rowNumber: 4,
          cells: makeRow({
            'Carimbo de data/hora': '15/12/2026 14:30:00',
            'Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?':
              'Sim',
            'Seu e-mail para contato': 'privado@pessoal.com',
            'Nome do serviço': 'Laboratório de Neuromodulação Aplicada',
            'Sigla do serviço (se houver)': 'LANA',
            'CNPJ do serviço': '12.345.678/0001-99',
            'Como o serviço está organizado?': 'Laboratório universitário',
            'O serviço faz parte da Rede NAPeN?': 'Sim',
            'Se faz parte: em que ano o serviço aderiu à Rede NAPeN?': '2020',
            'O serviço está ligado a alguma instituição de ensino ou pesquisa?': 'Sim',
            'Se respondeu "Sim": qual a instituição de ensino ou pesquisa?': 'UFPE',
            'Em qual estado fica o serviço?': 'Pernambuco (PE)',
            'Em qual município? (PE)': 'Recife',
            'Endereço do serviço (rua e número)': 'Av. Prof. Moraes Rego, 1235',
            'CEP do serviço': '50670-901',
            'Que atividades o serviço realiza com neuromodulação não invasiva?':
              'Assistência clínica, Pesquisa científica, Extensão universitária',
            'Como é a gestão do serviço?': 'Público',
            'Qual a situação atual do serviço?': 'Em funcionamento',
            'Que faixas etárias o serviço atende?': 'Adultos (18 a 59 anos), Idosos (60 anos ou mais)',
            'Como as pessoas têm acesso ao atendimento ou aos protocolos do serviço?':
              'SUS, Projetos de pesquisa (gratuito)',
            'Quais técnicas de neuromodulação o serviço usa?': 'ETCC / tDCS, EMT / rTMS',
            'Quantas pessoas aplicam as técnicas no serviço, incluindo você?': '8',
            'Quantos equipamentos de neuromodulação o serviço tem?': '5',
            'Quais profissões aplicam as técnicas?': 'Fisioterapia, Enfermagem, Medicina',
            'Em quais condições o serviço usa as técnicas?':
              'AVC (Acidente Vascular Cerebral), Dor crônica, Zumbido',
            'Site do serviço': 'lana.ufpe.br',
            'Instagram do serviço': '@lanaufpe',
            'E-mail de contato do serviço para o público': 'contato@lana.ufpe.br',
            'Você autoriza que o serviço apareça no mapa público da Rede NAPeN?': 'Sim',
          }),
        },
        // 4. Serviço consentido mas NÃO autorizado no mapa público (LGPD)
        {
          rowNumber: 5,
          cells: makeRow({
            'Carimbo de data/hora': '16/12/2026 09:00:00',
            'Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?':
              'Sim',
            'Nome do serviço': 'Clínica Sigilosa SP',
            'Como o serviço está organizado?': 'Clínica privada',
            'Em qual estado fica o serviço?': 'SP',
            'Em qual município? (SP)': 'São Paulo',
            'Endereço do serviço (rua e número)': 'Rua Secreta, 999',
            'Que atividades o serviço realiza com neuromodulação não invasiva?': 'Assistência clínica',
            'Como é a gestão do serviço?': 'Privado',
            'Qual a situação atual do serviço?': 'Em implantação',
            'Que faixas etárias o serviço atende?': 'Crianças (0 a 11 anos)',
            'Como as pessoas têm acesso ao atendimento ou aos protocolos do serviço?':
              'Particular, Filantrópico / Gratuito',
            'Quais técnicas de neuromodulação o serviço usa?': 'ETCC / tDCS',
            'Quantas pessoas aplicam as técnicas no serviço, incluindo você?': '3',
            'Quantos equipamentos de neuromodulação o serviço tem?': '2',
            'Quais profissões aplicam as técnicas?': 'Psicologia, Educação Física',
            'Em quais condições o serviço usa as técnicas?': 'Depressão, Declínio cognitivo / Demências',
            'E-mail de contato do serviço para o público': 'nao-deve-vazar@sigilo.com',
            'Você autoriza que o serviço apareça no mapa público da Rede NAPeN?': 'Não',
          }),
        },
      ],
    };

    expect(isFormsTab(tab)).toBe(true);

    const { dataset, issues } = formsToDataset(tab, resolveMunicipio, {
      modifiedAt: '2026-12-17T00:00:00.000Z',
      now: new Date('2026-12-17T00:00:00.000Z'),
    });

    expect(issues).toEqual([]);
    expect(dataset.centers).toHaveLength(2);

    const lana = dataset.centers.find((c) => c.location.stateCode === 'PE');
    expect(lana).toBeDefined();
    if (!lana) throw new Error('Centro PE ausente');
    expect(lana.name).toBe('Laboratório de Neuromodulação Aplicada');
    expect(lana.publicOnMap).toBe(true);
    expect(lana.declaredPillars).toEqual(['ASSISTENCIA', 'PESQUISA', 'EXTENSAO']);
    expect(lana.modalities).toEqual(['tDCS', 'rTMS']);
    expect(lana.professions).toEqual(['Fisioterapeuta', 'Enfermeiro', 'Médico']);
    expect(lana.conditionIds).toEqual(['avc', 'dor-cronica', 'zumbido']);
    expect(lana.applicatorsCount).toBe(8);
    expect(lana.equipmentCount).toBe(5);

    const sigilosa = dataset.centers.find((c) => c.location.stateCode === 'SP');
    expect(sigilosa).toBeDefined();
    if (!sigilosa) throw new Error('Centro SP ausente');
    expect(sigilosa.publicOnMap).toBe(false);
    expect(sigilosa.name).not.toContain('Sigilosa');
    expect(sigilosa.location.address).toBeUndefined();
    expect(sigilosa.contact.email).toBeUndefined();

    // Verifica KPIs, Mapa e Projeções LGPD
    const index = buildIndex(dataset);
    const scope = computeScope(index, {});
    const kpis = computeKpis(index, scope);
    expect(kpis.centers.total).toBe(2);
    expect(kpis.centers.publicTotal).toBe(1);
    expect(kpis.professionals.total).toBe(11);
    expect(kpis.equipment.units).toBe(7);

    // Projeções públicas ocultam a clínica sigilosa
    expect(toCenterSummary(index, lana.id)).toBeDefined();
    expect(toCenterSummary(index, sigilosa.id)).toBeUndefined();
    expect(toCenterDetail(index, sigilosa.id)).toBeUndefined();

    // Mapa: SP entra nos agregados, mas NÃO entra na lista nominal do município
    const mapSp = computeMap(index, { states: ['SP'] });
    expect(mapSp.focus?.municipalities[0]?.centers).toBe(1);
    expect(mapSp.focus?.municipalities[0]?.centerList).toEqual([]);
  });

  it('atribui coordenadas por centroide IBGE apenas a serviços públicos, espalhando múltiplos na mesma cidade, e integra com parseCsvGrid', () => {
    const csvLines = [
      HEADERS.map((h) => `"${h.replaceAll('"', '""')}"`).join(','),
      // 1. Público 1 em Recife
      makeRow({
        'Carimbo de data/hora': '10/12/2026 08:00:00',
        'Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?': 'Sim',
        'Nome do serviço': 'Serviço A Recife',
        'Em qual estado fica o serviço?': 'PE',
        'Em qual município? (PE)': 'Recife',
        'Quais técnicas de neuromodulação o serviço usa?': 'ETCC / tDCS',
        'Você autoriza que o serviço apareça no mapa público da Rede NAPeN?': 'Sim',
      })
        .map((c) => `"${c.replaceAll('"', '""')}"`)
        .join(','),
      // 2. Público 2 em Recife (mesma cidade -> recebe jitter determinístico)
      makeRow({
        'Carimbo de data/hora': '11/12/2026 09:00:00',
        'Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?': 'Sim',
        'Nome do serviço': 'Serviço B Recife',
        'Em qual estado fica o serviço?': 'PE',
        'Em qual município? (PE)': 'Recife',
        'Quais técnicas de neuromodulação o serviço usa?': 'EMT / rTMS',
        'Você autoriza que o serviço apareça no mapa público da Rede NAPeN?': 'Sim',
      })
        .map((c) => `"${c.replaceAll('"', '""')}"`)
        .join(','),
      // 3. Cópia mais antiga do Serviço A (deduplicação composta por nome+UF+município)
      makeRow({
        'Carimbo de data/hora': '01/12/2026 08:00:00',
        'Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?': 'Sim',
        'Nome do serviço': 'Serviço A Recife',
        'Em qual estado fica o serviço?': 'PE',
        'Em qual município? (PE)': 'Recife',
        'Quais técnicas de neuromodulação o serviço usa?': 'ETRA / tRNS',
        'Você autoriza que o serviço apareça no mapa público da Rede NAPeN?': 'Sim',
      })
        .map((c) => `"${c.replaceAll('"', '""')}"`)
        .join(','),
      // 4. Serviço NÃO público em Recife (nunca recebe coordenadas por LGPD)
      makeRow({
        'Carimbo de data/hora': '12/12/2026 10:00:00',
        'Você concorda em participar do Censo e com o uso dos dados conforme descrito acima?': 'Sim',
        'Nome do serviço': 'Serviço Privado Oculto',
        'Em qual estado fica o serviço?': 'PE',
        'Em qual município? (PE)': 'Recife',
        'Você autoriza que o serviço apareça no mapa público da Rede NAPeN?': 'Não',
      })
        .map((c) => `"${c.replaceAll('"', '""')}"`)
        .join(','),
    ].join('\n');

    const [header = [], ...rows] = parseCsvGrid(csvLines);
    const tab: SheetTab = {
      name: 'Respostas ao formulário 1',
      header,
      rows: rows.map((cells, idx) => ({ rowNumber: idx + 2, cells })),
    };

    const { dataset, issues } = formsToDataset(tab, resolveMunicipio, {
      modifiedAt: '2026-12-17T00:00:00.000Z',
      resolveCoords: resolveMunicipioCoords,
    });

    expect(issues).toEqual([]);
    expect(dataset.centers).toHaveLength(3);

    const pubA = dataset.centers.find((c) => c.name === 'Serviço A Recife');
    const pubB = dataset.centers.find((c) => c.name === 'Serviço B Recife');
    const priv = dataset.centers.find((c) => c.publicOnMap === false);

    expect(pubA?.modalities).toEqual(['tDCS']); // manteve o envio mais recente (10/12)
    expect(pubA?.location.coordinates).toBeDefined();
    expect(pubB?.location.coordinates).toBeDefined();
    // Dois serviços em Recife têm coordenadas distintas (não empilhadas)
    expect(pubB?.location.coordinates).not.toEqual(pubA?.location.coordinates);
    // Serviço não público NUNCA recebe coordenadas
    expect(priv?.location.coordinates).toBeUndefined();
  });
});
