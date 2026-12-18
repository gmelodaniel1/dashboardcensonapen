import { render, screen, within } from '@testing-library/react';
import { withNuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactElement } from 'react';
import type { Topology } from 'topojson-specification';
import { describe, expect, it, vi } from 'vitest';

import ufMeshJson from '../../../test/fixtures/geo/br-uf.topo.json';
import { miniDataset } from '../../../test/fixtures/mini-dataset';
import type { DashboardViewDTO } from '@/domain/schemas/dtos';
import type { DashboardFilters } from '@/domain/schemas/filters';
import { CenterDrawer } from '@/features/center-drawer/CenterDrawer';
import { DirectoryPanel } from '@/features/directory/DirectoryPanel';
import { KpiRow } from '@/features/kpis/KpiRow';
import { DashboardShell } from '@/features/layout/DashboardShell';
import { CHOROPLETH_COLORS } from '@/features/map/geo/colors';
import { NapenMap } from '@/features/map/NapenMap';
import { buildIndex } from '@/server/engine/dataset-index';
import { computeCharts } from '@/server/engine/charts';
import { computeFacets } from '@/server/engine/facets';
import { computeKpis } from '@/server/engine/kpis';
import { computeMap } from '@/server/engine/map';
import { computeScope } from '@/server/engine/scope';
import { toCenterDetail } from '@/server/engine/projections';
import { paginate } from '@/server/engine/paginate-sort';

import {
  ChartsSection,
  DirectorySection,
  DrawerSection,
  KpiSection,
  MapSection,
  RegionSection,
  StaleSection,
} from './DashboardSections';

const index = buildIndex(miniDataset);

function viewFor(filters: DashboardFilters, stale = false): DashboardViewDTO {
  const scope = computeScope(index, filters);
  return {
    meta: {
      generatedAt: '2026-11-12T15:30:00.000Z',
      datasetVersion: 'v1',
      dataUpdatedAt: '2026-11-12T14:00:00.000Z',
      dataStale: stale,
      appliedFilters: filters,
      activeFilterCount: Object.keys(filters).length,
      scopeCounts: {
        centers: scope.centerIds.length,
        professionals: scope.professionalIds.length,
        equipments: scope.equipmentIds.length,
      },
    },
    kpis: computeKpis(index, scope),
    facets: computeFacets(index, filters),
    charts: computeCharts(index, scope),
    map: computeMap(index, filters),
  };
}

/** Renderiza um Server Component assíncrono resolvendo-o antes (como o Next faz). */
async function renderSection(element: Promise<ReactElement | null>, search = '') {
  return render(<>{await element}</>, {
    wrapper: withNuqsTestingAdapter({ searchParams: search, hasMemory: true }),
  });
}

// Combinação contraditória: região Sul × UF PE → nenhum centro (e nenhum erro).
const EMPTY: DashboardFilters = { regions: ['Sul'], states: ['PE'] };

describe('página sem resultados (|C*| = 0)', () => {
  const view = viewFor(EMPTY);

  it('a combinação contraditória (região × UF) dá escopo vazio, sem erro', () => {
    expect(view.meta.scopeCounts).toEqual({ centers: 0, professionals: 0, equipments: 0 });
  });

  it('KPIs em 0, com "—" nos percentuais e as 27 UFs de cobertura', async () => {
    await renderSection(KpiSection({ view: Promise.resolve(view) }));
    const centers = screen.getByRole('article', { name: 'Serviços' });
    expect(within(centers).getByText('0')).toBeInTheDocument();
    expect(centers).toHaveTextContent('Públicos — · Privados — · Filantrópicos —');
    expect(screen.getByRole('article', { name: 'Cobertura' })).toHaveTextContent('0 de 27 UFs');
  });

  it('os gráficos mostram "Nenhum dado para os filtros atuais"', async () => {
    const regions = await renderSection(RegionSection({ view: Promise.resolve(view) }));
    expect(screen.getByText('Nenhum dado para os filtros atuais')).toBeInTheDocument();
    regions.unmount();
    await renderSection(ChartsSection({ view: Promise.resolve(view) }));
    expect(screen.getAllByText('Nenhum dado para os filtros atuais')).toHaveLength(6);
  });

  it('o mapa mostra as UFs neutras e a legenda sem dados, sem pontos', async () => {
    const mesh = ufMeshJson as unknown as Topology;
    // com Sul filtrado, `states` é ignorado no nível Brasil: usa-se um escopo realmente vazio
    const emptyMap = computeMap(index, { regions: ['Norte'], types: ['HOSPITAL'] });
    render(<NapenMap map={emptyMap} selectedStates={[]} loadMesh={() => Promise.resolve(mesh)} />, {
      wrapper: withNuqsTestingAdapter({ searchParams: '' }),
    });
    const pe = await screen.findByRole('button', { name: 'Pernambuco: 0 centros' });
    expect(pe.getAttribute('fill')).toBe(CHOROPLETH_COLORS[0]);
    expect(screen.getByText('Sem dados para os filtros atuais')).toBeInTheDocument();
    expect(emptyMap.markers).toEqual([]);
  });

  it('a tabela de centros mostra "Nenhum centro encontrado" + "Limpar filtros"', async () => {
    const data = paginate([], 1, 20);
    render(
      <DirectoryPanel
        tab="centers"
        data={data}
        counts={{ centers: 0, professionals: 0, equipments: 0 }}
      />,
      { wrapper: withNuqsTestingAdapter({ searchParams: '?regions=Sul&states=PE' }) },
    );
    expect(screen.getByText('Nenhum centro encontrado')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Limpar filtros' })).toBeInTheDocument();
  });
});

describe('aba vazia com C* não vazio', () => {
  it('Pesquisadores & Clínicos vazia mostra a mensagem específica da aba', () => {
    render(
      <DirectoryPanel
        tab="professionals"
        data={paginate([], 1, 20)}
        counts={{ centers: 9, professionals: 0, equipments: 10 }}
      />,
      { wrapper: withNuqsTestingAdapter({ searchParams: '?tab=professionals' }) },
    );
    expect(screen.getByText('Nenhum pesquisador ou clínico encontrado')).toBeInTheDocument();
    // os contadores das outras abas continuam mostrando que há dados
    expect(screen.getByRole('tab', { name: /centros/i })).toHaveTextContent('9');
  });
});

describe('center=inexistente com filtros válidos', () => {
  it('a página (diretório) segue renderizando junto do drawer de "não encontrado"', async () => {
    const view = viewFor({ states: ['PE'] });
    const content = { tab: 'centers' as const, data: paginate([], 1, 20) };
    await renderSection(
      DirectorySection({ view: Promise.resolve(view), content }),
      '?states=PE&center=inexistente',
    );
    expect(screen.getByRole('tablist', { name: 'Diretório' })).toBeInTheDocument();
    render(<CenterDrawer detail={null} />, {
      wrapper: withNuqsTestingAdapter({ searchParams: '?center=inexistente' }),
    });
    expect(screen.getByRole('dialog')).toHaveTextContent('Centro não encontrado');
  });

  it('com um centro válido na URL o drawer mostra o detalhe', async () => {
    const detail = toCenterDetail(index, 'c1');
    await renderSection(DrawerSection({ detail: Promise.resolve(detail ?? null) }), '?center=c1');
    expect(await screen.findByRole('dialog')).toHaveTextContent('LANA');
  });
});

describe('dados desatualizados (D26)', () => {
  it('mostra a faixa quando meta.dataStale é true', async () => {
    await renderSection(StaleSection({ view: Promise.resolve(viewFor({}, true)) }));
    expect(screen.getByRole('status')).toHaveTextContent(
      'Exibindo dados de 12/11 14:00 — a planilha está temporariamente indisponível',
    );
  });

  it('não mostra nada com os dados frescos', async () => {
    const { container } = await renderSection(StaleSection({ view: Promise.resolve(viewFor({})) }));
    expect(container).toBeEmptyDOMElement();
  });
});

describe('seções do mapa e shell juntos', () => {
  it('MapSection passa as UFs selecionadas ao mapa (esmaece as demais com 2+ UFs)', async () => {
    const mesh = ufMeshJson as unknown as Topology;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(mesh) })),
    );
    await renderSection(
      MapSection({ view: Promise.resolve(viewFor({ states: ['PE', 'SP'] })) }),
      '?states=PE,SP',
    );
    expect(await screen.findByRole('button', { name: /Rio Grande do Norte/ })).toHaveAttribute(
      'opacity',
      '0.25',
    );
    vi.unstubAllGlobals();
  });

  it('o shell com a view vazia renderiza sem erro', () => {
    render(
      <DashboardShell activeFilterCount={2} header={<header>h</header>} sidebar={<div />}>
        <KpiRow kpis={viewFor(EMPTY).kpis} />
      </DashboardShell>,
      { wrapper: withNuqsTestingAdapter({ searchParams: '' }) },
    );
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
