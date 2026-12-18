import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactElement } from 'react';
import type { Topology } from 'topojson-specification';
import { axe } from 'vitest-axe';
import { beforeEach, describe, expect, it } from 'vitest';

import peMeshJson from '../../test/fixtures/geo/municipios/PE.topo.json';
import ufMeshJson from '../../test/fixtures/geo/br-uf.topo.json';
import { miniDataset } from '../../test/fixtures/mini-dataset';
import type { DashboardFilters } from '@/domain/schemas/filters';
import { CenterDrawer } from '@/features/center-drawer/CenterDrawer';
import { DirectoryPanel } from '@/features/directory/DirectoryPanel';
import { FilterSidebar } from '@/features/filters/FilterSidebar';
import { KpiRow } from '@/features/kpis/KpiRow';
import type { MeshLoader } from '@/features/map/geo/load-mesh';
import { NapenMap } from '@/features/map/NapenMap';
import { buildIndex } from '@/server/engine/dataset-index';
import { computeFacets } from '@/server/engine/facets';
import { computeKpis } from '@/server/engine/kpis';
import { computeMap } from '@/server/engine/map';
import { paginate } from '@/server/engine/paginate-sort';
import { toCenterDetail, toCenterSummary } from '@/server/engine/projections';
import { computeScope } from '@/server/engine/scope';

// Zero violações SÉRIAS ou CRÍTICAS do axe (SPEC §14.7). Limitações do jsdom: não há layout nem
// cálculo de cor, então `color-contrast` não roda aqui (o contraste dos tokens segue AA por projeto)
// e a regra de "landmarks" não se aplica a componentes isolados.

const index = buildIndex(miniDataset);
const ufMesh = ufMeshJson as unknown as Topology;
const peMesh = peMeshJson as unknown as Topology;
const loader: MeshLoader = (path) =>
  Promise.resolve(path.includes('/municipios/') ? peMesh : ufMesh);

beforeEach(() => {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
});

async function expectNoSeriousViolations(container: Element) {
  const results = await axe(container, {
    rules: { region: { enabled: false }, 'color-contrast': { enabled: false } },
  });
  const serious = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.html.slice(0, 90)).join(' | ')}`);
  expect(serious).toEqual([]);
}

const withUrl = (search = '') => withNuqsTestingAdapter({ searchParams: search, hasMemory: true });
const view = (ui: ReactElement, search = '') => render(ui, { wrapper: withUrl(search) });

describe('acessibilidade (axe): o detector funciona', () => {
  it('canário: um botão sem nome e uma imagem sem alt SÃO detectados', async () => {
    const { container } = render(
      <div>
        <button type="button" />
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src="x.png" />
      </div>,
    );
    const results = await axe(container, { rules: { region: { enabled: false } } });
    const ids = results.violations.map((v) => v.id);
    expect(ids).toContain('button-name');
    expect(ids).toContain('image-alt');
  });
});

describe('acessibilidade (axe)', () => {
  it('FilterSidebar', async () => {
    const { container } = view(<FilterSidebar facets={computeFacets(index, {})} />);
    await expectNoSeriousViolations(container);
  });

  it('FilterSidebar com filtros selecionados e opções desabilitadas', async () => {
    const filters: DashboardFilters = { states: ['PE'], modalities: ['rTMS'], verified: true };
    const { container } = view(
      <FilterSidebar facets={computeFacets(index, filters)} />,
      '?states=PE&modalities=rTMS&verified=1',
    );
    await expectNoSeriousViolations(container);
  });

  it('KpiRow', async () => {
    const { container } = view(<KpiRow kpis={computeKpis(index, computeScope(index, {}))} />);
    await expectNoSeriousViolations(container);
  });

  it('NapenMap · nível Brasil', async () => {
    const { container } = view(
      <NapenMap map={computeMap(index, {})} selectedStates={[]} loadMesh={loader} />,
    );
    await screen.findByRole('group', { name: /mapa do brasil/i });
    await expectNoSeriousViolations(container);
  });

  it('NapenMap · nível Brasil com o cartão da UF aberto', async () => {
    const user = userEvent.setup();
    const { container } = view(
      <NapenMap map={computeMap(index, {})} selectedStates={[]} loadMesh={loader} />,
    );
    await user.hover(await screen.findByRole('button', { name: /Pernambuco/ }));
    await screen.findByRole('status', { name: /resumo de pernambuco/i });
    await expectNoSeriousViolations(container);
  });

  it('NapenMap · nível Estado', async () => {
    const { container } = view(
      <NapenMap
        map={computeMap(index, { states: ['PE'] })}
        selectedStates={['PE']}
        loadMesh={loader}
      />,
      '?states=PE',
    );
    await screen.findByRole('group', { name: /mapa de pernambuco/i });
    await expectNoSeriousViolations(container);
  });

  it('DirectoryTabs + tabela de centros', async () => {
    const scope = computeScope(index, {});
    const rows = scope.centerIds.flatMap((id) => toCenterSummary(index, id) ?? []);
    const { container } = view(
      <DirectoryPanel
        tab="centers"
        data={paginate(rows, 1, 20)}
        counts={{ centers: rows.length, professionals: 12, equipments: 10 }}
      />,
    );
    await expectNoSeriousViolations(container);
  });

  it('CenterDrawer aberto', async () => {
    const detail = toCenterDetail(index, 'c1') ?? null;
    view(<CenterDrawer detail={detail} />, '?center=c1');
    const dialog = await screen.findByRole('dialog');
    await expectNoSeriousViolations(dialog);
  });

  it('CenterDrawer "Centro não encontrado"', async () => {
    view(<CenterDrawer detail={null} />, '?center=zzz');
    await expectNoSeriousViolations(await screen.findByRole('dialog'));
  });
});
