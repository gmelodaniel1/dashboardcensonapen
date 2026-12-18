import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';

import type { DashboardViewDTO } from '@/domain/schemas/dtos';

import { AccessChart } from './AccessChart';
import { ChartEmpty } from './ChartEmpty';
import { CHART_COLORS } from './colors';
import { ModalityRanking } from './ModalityRanking';
import { PillarChart } from './PillarChart';
import { RegionChart } from './RegionChart';
import { SrDataTable } from './SrDataTable';

vi.mock('recharts', () => import('../../../test/mocks/recharts'));

type Charts = DashboardViewDTO['charts'];

function withUrl(search = '') {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  return {
    onUrlUpdate,
    wrapper: withNuqsTestingAdapter({ searchParams: search, onUrlUpdate, hasMemory: true }),
    lastParams: () => onUrlUpdate.mock.calls.at(-1)?.[0].searchParams,
  };
}

const byRegion: Charts['byRegion'] = [
  { region: 'Norte', count: 1 },
  { region: 'Nordeste', count: 12 },
  { region: 'Centro-Oeste', count: 0 },
  { region: 'Sudeste', count: 8 },
  { region: 'Sul', count: 3 },
];
const byState: Charts['byState'] = [
  { uf: 'PE', count: 7 },
  { uf: 'SP', count: 5 },
];

describe('RegionChart', () => {
  it('mostra as regiões e clicar em "Nordeste" alterna regions=Nordeste', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    render(<RegionChart byRegion={byRegion} byState={byState} />, { wrapper });
    await user.click(screen.getByRole('button', { name: 'Nordeste: 12' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('regions')).toBe('Nordeste');
  });

  it('alterna entre Região e UF; clicar numa UF alterna states', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    render(<RegionChart byRegion={byRegion} byState={byState} />, { wrapper });

    const regionTab = screen.getByRole('button', { name: 'Região' });
    const stateTab = screen.getByRole('button', { name: 'UF' });
    expect(regionTab).toHaveAttribute('aria-pressed', 'true');
    expect(stateTab).toHaveAttribute('aria-pressed', 'false');

    await user.click(stateTab);
    expect(stateTab).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: 'Nordeste: 12' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'PE: 7' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('states')).toBe('PE');
  });

  it('o item selecionado aparece destacado (cor de seleção) e os demais ficam esmaecidos', () => {
    const { wrapper } = withUrl('?regions=Nordeste');
    render(<RegionChart byRegion={byRegion} byState={byState} />, { wrapper });
    const selected = screen.getByRole('button', { name: 'Nordeste: 12' });
    const other = screen.getByRole('button', { name: 'Sudeste: 8' });
    expect(selected).toHaveAttribute('data-fill', CHART_COLORS.selected);
    expect(selected).toHaveAttribute('data-opacity', '1');
    expect(other).toHaveAttribute('data-fill', CHART_COLORS.bar);
    expect(Number(other.getAttribute('data-opacity'))).toBeLessThan(1);
  });

  it('sem seleção, todas as barras têm opacidade total', () => {
    const { wrapper } = withUrl();
    render(<RegionChart byRegion={byRegion} byState={byState} />, { wrapper });
    expect(screen.getByRole('button', { name: 'Sul: 3' })).toHaveAttribute('data-opacity', '1');
  });

  it('tem role="img" com aria-label descritivo e uma tabela acessível com os dados', () => {
    const { wrapper } = withUrl();
    render(<RegionChart byRegion={byRegion} byState={byState} />, { wrapper });
    const img = screen.getByRole('img', { name: /serviços por região/i });
    expect(img.getAttribute('aria-label')).toContain('Nordeste: 12');
    const table = screen.getByRole('table', { name: /serviços por região/i });
    expect(within(table).getAllByRole('row')).toHaveLength(1 + byRegion.length);
  });

  it('dados todos em 0 mostram "Nenhum dado para os filtros atuais"', () => {
    const { wrapper } = withUrl();
    render(<RegionChart byRegion={byRegion.map((r) => ({ ...r, count: 0 }))} byState={[]} />, {
      wrapper,
    });
    expect(screen.getByText('Nenhum dado para os filtros atuais')).toBeInTheDocument();
    expect(screen.queryByTestId('bar-chart')).toBeNull();
  });
});

describe('ModalityRanking', () => {
  const data: Charts['modalityRanking'] = [
    { modality: 'tDCS', centers: 40, units: 120 },
    { modality: 'iTBS_cTBS', centers: 10, units: 14 },
  ];

  it('mantém a ordem recebida e usa o rótulo "iTBS/cTBS"', () => {
    const { wrapper } = withUrl();
    render(<ModalityRanking data={data} />, { wrapper });
    const bars = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(bars).toEqual(['ETCC / tDCS: 40', 'iTBS/cTBS: 10']);
  });

  it('a tabela acessível mostra centros e unidades de cada modalidade', () => {
    const { wrapper } = withUrl();
    render(<ModalityRanking data={data} />, { wrapper });
    const row = screen.getByRole('row', { name: /iTBS\/cTBS/ });
    expect(row).toHaveTextContent('10');
    expect(row).toHaveTextContent('14');
  });

  it('clique alterna modalities', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    render(<ModalityRanking data={data} />, { wrapper });
    await user.click(screen.getByRole('button', { name: 'iTBS/cTBS: 10' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('modalities')).toBe('iTBS_cTBS');
  });

  it('segundo clique remove o filtro (alternância)', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl('?modalities=tDCS');
    render(<ModalityRanking data={data} />, { wrapper });
    await user.click(screen.getByRole('button', { name: 'ETCC / tDCS: 40' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.has('modalities')).toBe(false);
  });
});

describe('PillarChart e AccessChart', () => {
  it('PillarChart: usa as cores dos pilares e o clique alterna pillars', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    render(
      <PillarChart
        data={[
          { pillar: 'PESQUISA', count: 5 },
          { pillar: 'ENSINO', count: 3 },
          { pillar: 'ASSISTENCIA', count: 9 },
          { pillar: 'INOVACAO', count: 1 },
        ]}
      />,
      { wrapper },
    );
    expect(screen.getByRole('button', { name: 'Pesquisa científica: 5' })).toHaveAttribute(
      'data-fill',
      CHART_COLORS.pillar.PESQUISA,
    );
    expect(screen.getByRole('button', { name: 'Inovação: 1' })).toHaveAttribute(
      'data-fill',
      CHART_COLORS.pillar.INOVACAO,
    );
    await user.click(screen.getByRole('button', { name: 'Ensino / Capacitação: 3' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('pillars')).toBe('ENSINO');
  });

  it('AccessChart: clique alterna access', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    render(
      <AccessChart
        data={[
          { access: 'SUS_GRATUITO', count: 14 },
          { access: 'PARTICULAR', count: 6 },
        ]}
      />,
      { wrapper },
    );
    await user.click(screen.getByRole('button', { name: 'SUS: 14' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('access')).toBe('SUS_GRATUITO');
  });

  it('pilar selecionado fica destacado e os outros esmaecem', () => {
    const { wrapper } = withUrl('?pillars=ENSINO');
    render(
      <PillarChart
        data={[
          { pillar: 'PESQUISA', count: 5 },
          { pillar: 'ENSINO', count: 3 },
        ]}
      />,
      { wrapper },
    );
    expect(screen.getByRole('button', { name: 'Ensino / Capacitação: 3' })).toHaveAttribute(
      'data-opacity',
      '1',
    );
    expect(
      Number(
        screen.getByRole('button', { name: 'Pesquisa científica: 5' }).getAttribute('data-opacity'),
      ),
    ).toBeLessThan(1);
  });

  it('dados zerados → ChartEmpty', () => {
    const { wrapper } = withUrl();
    render(<AccessChart data={[{ access: 'SUS_GRATUITO', count: 0 }]} />, { wrapper });
    expect(screen.getByText('Nenhum dado para os filtros atuais')).toBeInTheDocument();
  });
});

describe('SrDataTable e ChartEmpty', () => {
  it('SrDataTable renderiza uma linha por item, só para leitores de tela', () => {
    const { container } = render(
      <SrDataTable
        caption="Exemplo"
        columns={['Nome', 'Valor']}
        rows={[
          ['A', 1],
          ['B', 2],
          ['C', 3],
        ]}
      />,
    );
    expect(screen.getAllByRole('row')).toHaveLength(4);
    expect(screen.getByRole('table', { name: 'Exemplo' })).toBeInTheDocument();
    expect(container.firstElementChild?.className).toContain('sr-only');
  });

  it('ChartEmpty mostra a mensagem padrão', () => {
    render(<ChartEmpty />);
    expect(screen.getByText('Nenhum dado para os filtros atuais')).toBeInTheDocument();
  });
});
