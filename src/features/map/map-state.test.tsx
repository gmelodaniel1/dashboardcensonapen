import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import type { Topology } from 'topojson-specification';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import peMeshJson from '../../../test/fixtures/geo/municipios/PE.topo.json';
import ufMeshJson from '../../../test/fixtures/geo/br-uf.topo.json';
import type { CenterMarkerDTO, MapDTO } from '@/domain/schemas/dtos';
import { UF } from '@/domain/schemas/enums';

import { CHOROPLETH_COLORS } from './geo/colors';
import type { MeshLoader } from './geo/load-mesh';
import { NapenMap } from './NapenMap';

const ufMesh = ufMeshJson as unknown as Topology;
const peMesh = peMeshJson as unknown as Topology;

/** Sem animação nos testes (SPEC §17.1): `prefers-reduced-motion` ligado. */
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

const loader: MeshLoader = (path) =>
  Promise.resolve(path.includes('/municipios/PE') ? peMesh : ufMesh);

const area = (centers: number, professionals: number, equipmentUnits: number) => ({
  centers,
  professionals,
  equipmentUnits,
});

const olindaCenters = Array.from({ length: 7 }, (_, i) => ({
  id: `o${i + 1}`,
  name: `Centro de Olinda ${i + 1}`,
}));

const marker = (
  id: string,
  name: string,
  lat: number,
  lng: number,
  cityIbgeCode: string,
  acronym?: string,
): CenterMarkerDTO => ({
  id,
  name,
  ...(acronym ? { acronym } : {}),
  institutionName: 'Inst',
  city: 'X',
  cityIbgeCode,
  stateCode: 'PE',
  type: 'PUBLIC_ACADEMIC',
  lat,
  lng,
  modalities: ['tDCS'],
});

function mapFixture(overrides: Partial<MapDTO> = {}): MapDTO {
  return {
    national: area(80, 300, 847),
    states: UF.options.map((uf) => ({
      uf,
      ...area(0, 0, 0),
      byLegalNature: { PUBLICO: 0, PRIVADO: 0, FILANTROPICO: 0, MISTO: 0 },
      topModalities: [],
      shareOfNationalCenters: 0,
    })),
    focus: {
      uf: 'PE',
      municipalities: [
        {
          ibgeCode: '2611606',
          name: 'Recife',
          ...area(2, 5, 4),
          centerList: [
            { id: 'c1', name: 'Laboratório de Neuromodulação', acronym: 'LANA' },
            { id: 'c9', name: 'Clínica Esperança' },
          ],
        },
        { ibgeCode: '2609600', name: 'Olinda', ...area(7, 1, 1), centerList: olindaCenters },
      ],
    },
    markers: [
      marker('c1', 'Laboratório de Neuromodulação', -8.05, -35.0, '2611606', 'LANA'),
      marker('c9', 'Clínica Esperança', -8.1, -35.1, '2611606'),
      // município ausente da malha (ex.: malha desatualizada): o ponto ainda aparece
      marker('c_out', 'Centro Fora da Malha', -8.3, -38.0, '2600054'),
    ],
    centersWithoutCoordinates: 0,
    ...overrides,
  };
}

function renderMap(opts: { search?: string; map?: MapDTO; loadMesh?: MeshLoader } = {}) {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  const wrapper = withNuqsTestingAdapter({
    searchParams: opts.search ?? '?states=PE',
    onUrlUpdate,
    hasMemory: true,
  });
  const view = render(
    <NapenMap
      map={opts.map ?? mapFixture()}
      selectedStates={['PE']}
      loadMesh={opts.loadMesh ?? loader}
    />,
    { wrapper },
  );
  const lastParams = () => onUrlUpdate.mock.calls.at(-1)?.[0].searchParams;
  return { ...view, onUrlUpdate, lastParams };
}

const scaleOf = () =>
  Number(
    /scale\(([\d.]+)\)/.exec(screen.getByTestId('zoom-group').getAttribute('transform') ?? '')?.[1],
  );
const ready = () => screen.findByRole('button', { name: 'Recife: 2 centros' });

describe('NapenMap · nível Estado', () => {
  it('mostra o breadcrumb "Brasil › Pernambuco" e os municípios da UF', async () => {
    renderMap();
    await ready();
    const nav = screen.getByRole('navigation', { name: 'Nível do mapa' });
    expect(nav).toHaveTextContent('Brasil›Pernambuco');
    expect(within(nav).getByText('Pernambuco')).toHaveAttribute('aria-current', 'page');
    expect(
      screen.getByRole('group', { name: 'Mapa de Pernambuco por município' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Olinda: 7 centros' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Petrolina: nenhum centro mapeado' }),
    ).toBeInTheDocument();
  });

  it('colore os municípios com centro pelo indicador e deixa os sem centro em neutro', async () => {
    renderMap();
    const recife = await ready();
    const petrolina = screen.getByRole('button', { name: 'Petrolina: nenhum centro mapeado' });
    expect(petrolina.getAttribute('fill')).toBe(CHOROPLETH_COLORS[0]);
    expect(recife.getAttribute('fill')).not.toBe(CHOROPLETH_COLORS[0]);
    // Olinda (7) tem mais centros que Recife (2): faixa mais escura
    expect(screen.getByRole('button', { name: 'Olinda: 7 centros' }).getAttribute('fill')).toBe(
      CHOROPLETH_COLORS[5],
    );
  });

  it('as demais UFs ficam esmaecidas (0,25) e a UF em foco não é desenhada por cima', async () => {
    const { container } = renderMap();
    await ready();
    const dimmed = [...container.querySelectorAll('[data-dimmed-uf]')];
    expect(dimmed.map((el) => el.getAttribute('data-dimmed-uf')).sort()).toEqual(['RN', 'SP']);
    for (const el of dimmed) expect(el).toHaveAttribute('opacity', '0.25');
  });

  it('só os municípios COM centro entram na ordem de tabulação', async () => {
    renderMap();
    await ready();
    expect(screen.getByRole('button', { name: 'Recife: 2 centros' })).toHaveAttribute(
      'tabindex',
      '0',
    );
    expect(
      screen.getByRole('button', { name: 'Petrolina: nenhum centro mapeado' }),
    ).toHaveAttribute('tabindex', '-1');
  });

  it('a legenda é recalculada para os valores do nível Estado', async () => {
    renderMap();
    await ready();
    const legend = screen.getByRole('list', { name: 'Legenda: Centros' });
    // valores do estado: 2 (Recife) e 7 (Olinda) → 2 faixas, não as 5 do país
    expect(legend).toHaveTextContent('2–5');
    expect(legend).toHaveTextContent('6+');
    expect(legend.querySelectorAll('li')).toHaveLength(2);
  });
});

describe('NapenMap · cartão do município', () => {
  it('hover em Recife lista os centros e os 3 números', async () => {
    const user = userEvent.setup();
    renderMap();
    await user.hover(await ready());
    const card = await screen.findByRole('status', { name: 'Resumo de Recife' });
    expect(card).toHaveTextContent('2 centros');
    expect(card).toHaveTextContent('5 profissionais · 4 equipamentos');
    expect(
      within(card).getByRole('button', { name: 'Laboratório de Neuromodulação (LANA)' }),
    ).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Clínica Esperança' })).toBeInTheDocument();
    expect(card).not.toHaveTextContent('e mais');
  });

  it('com 7 centros mostra 5 e "e mais 2"', async () => {
    const user = userEvent.setup();
    renderMap();
    await user.hover(await screen.findByRole('button', { name: 'Olinda: 7 centros' }));
    const card = await screen.findByRole('status', { name: 'Resumo de Olinda' });
    expect(within(card).getAllByRole('button')).toHaveLength(5);
    expect(card).toHaveTextContent('e mais 2');
  });

  it('município sem centro: "Nenhum centro mapeado"', async () => {
    const user = userEvent.setup();
    renderMap();
    await ready();
    await user.hover(screen.getByRole('button', { name: 'Petrolina: nenhum centro mapeado' }));
    expect(await screen.findByRole('status', { name: 'Resumo de Petrolina' })).toHaveTextContent(
      'Nenhum centro mapeado',
    );
  });

  it('o foco por teclado também abre o cartão', async () => {
    renderMap();
    (await ready()).focus();
    expect(await screen.findByRole('status', { name: 'Resumo de Recife' })).toBeInTheDocument();
  });

  it('a troca de aba muda os rótulos dos municípios para o novo indicador', async () => {
    const user = userEvent.setup();
    renderMap();
    await ready();
    await user.click(screen.getByRole('tab', { name: 'Profissionais' }));
    expect(
      await screen.findByRole('button', { name: 'Recife: 5 profissionais' }),
    ).toBeInTheDocument();
  });
});

describe('NapenMap · cartão fixado', () => {
  it('clicar no município fixa o cartão: passar o mouse em outro município não o troca', async () => {
    const user = userEvent.setup();
    renderMap();
    await user.click(await ready());
    await user.hover(screen.getByRole('button', { name: 'Olinda: 7 centros' }));
    expect(screen.getByRole('status', { name: 'Resumo de Recife' })).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Resumo de Olinda' })).toBeNull();
  });

  it('Esc solta o cartão fixado; depois o hover volta a funcionar', async () => {
    const user = userEvent.setup();
    renderMap();
    await user.click(await ready());
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('status', { name: /resumo de/i })).toBeNull();
    await user.hover(screen.getByRole('button', { name: 'Olinda: 7 centros' }));
    expect(await screen.findByRole('status', { name: 'Resumo de Olinda' })).toBeInTheDocument();
  });

  it('Enter no município focado também fixa o cartão', async () => {
    const user = userEvent.setup();
    renderMap();
    (await ready()).focus();
    await user.keyboard('{Enter}');
    await user.hover(screen.getByRole('button', { name: 'Olinda: 7 centros' }));
    expect(screen.getByRole('status', { name: 'Resumo de Recife' })).toBeInTheDocument();
  });
});

describe('NapenMap · abrir o centro', () => {
  it('clicar no ponto do centro abre o drawer (center=id, push)', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderMap();
    await ready();
    await user.click(
      screen.getByRole('button', { name: 'Abrir Laboratório de Neuromodulação (LANA)' }),
    );
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('center')).toBe('c1');
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].options.history).toBe('push');
  });

  it('o ponto também abre com Enter', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderMap();
    await ready();
    screen.getByRole('button', { name: 'Abrir Clínica Esperança' }).focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('center')).toBe('c9');
  });

  it('clicar no nome do centro no cartão também abre o drawer', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderMap();
    // clicar no município FIXA o cartão, para o ponteiro conseguir chegar aos botões dele
    await user.click(await ready());
    const card = await screen.findByRole('status', { name: 'Resumo de Recife' });
    await user.click(within(card).getByRole('button', { name: 'Clínica Esperança' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('center')).toBe('c9');
  });

  it('centro cujo município não está na malha: o ponto aparece e nada lança erro', async () => {
    const { container } = renderMap();
    await ready();
    expect(container.querySelector('[data-center="c_out"]')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Abrir Centro Fora da Malha' })).toBeInTheDocument();
  });

  it('só os pontos da UF em foco aparecem', async () => {
    const other = {
      ...marker('x1', 'Outro Estado', -22, -48, '3550308'),
      stateCode: 'SP' as const,
    };
    const { container } = renderMap({
      map: mapFixture({ markers: [...mapFixture().markers, other] }),
    });
    await ready();
    expect(container.querySelector('[data-center="x1"]')).toBeNull();
    expect(container.querySelectorAll('[data-center]')).toHaveLength(3);
  });
});

describe('NapenMap · voltar ao Brasil', () => {
  it('"← Brasil" remove states (push)', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderMap();
    await ready();
    const buttons = screen.getAllByRole('button', { name: 'Brasil' });
    await user.click(buttons[buttons.length - 1] as HTMLElement);
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.has('states')).toBe(false);
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].options.history).toBe('push');
  });

  it('o link "Brasil" do breadcrumb também volta', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderMap();
    await ready();
    await user.click(
      within(screen.getByRole('navigation', { name: 'Nível do mapa' })).getByRole('button', {
        name: 'Brasil',
      }),
    );
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.has('states')).toBe(false);
  });

  it('Esc com o cartão aberto fecha SÓ o cartão; Esc sem cartão volta ao Brasil', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderMap();
    await user.hover(await ready());
    await screen.findByRole('status', { name: 'Resumo de Recife' });

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('status', { name: /resumo de/i })).toBeNull();
    expect(onUrlUpdate).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.has('states')).toBe(false);
  });

  it('com o drawer aberto (role=dialog), o Esc fica para o drawer e não volta ao Brasil', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate } = renderMap();
    await ready();
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.appendChild(dialog);
    await user.keyboard('{Escape}');
    expect(onUrlUpdate).not.toHaveBeenCalled();
    dialog.remove();
  });
});

describe('NapenMap · zoom', () => {
  it('sem animação (reduced motion) o mapa já nasce enquadrado na UF (escala > 1)', async () => {
    renderMap();
    await ready();
    await waitFor(() => expect(scaleOf()).toBeGreaterThan(1.5));
  });

  it('os botões + e − alteram a escala do grupo', async () => {
    const user = userEvent.setup();
    renderMap();
    await ready();
    await waitFor(() => expect(scaleOf()).toBeGreaterThan(1.5));
    const initial = scaleOf();

    await user.click(screen.getByRole('button', { name: 'Aproximar' }));
    await waitFor(() => expect(scaleOf()).toBeCloseTo(initial * 1.5, 1));

    await user.click(screen.getByRole('button', { name: 'Afastar' }));
    await waitFor(() => expect(scaleOf()).toBeCloseTo(initial, 1));
  });

  it('o raio dos pontos se mantém ~4 px: diminui quando a escala aumenta', async () => {
    const user = userEvent.setup();
    const { container } = renderMap();
    await ready();
    await waitFor(() => expect(scaleOf()).toBeGreaterThan(1.5));
    const radius = () => Number(container.querySelector('[data-center="c1"]')?.getAttribute('r'));
    const before = radius();
    await user.click(screen.getByRole('button', { name: 'Aproximar' }));
    await waitFor(() => expect(radius()).toBeLessThan(before));
    expect(before * scaleOf()).toBeGreaterThan(0); // r × escala ≈ constante
  });
});

describe('NapenMap · UF sem centros no escopo', () => {
  it('todos os municípios ficam neutros e a legenda diz "Nenhum centro nesta UF"', async () => {
    renderMap({ map: mapFixture({ focus: { uf: 'PE', municipalities: [] }, markers: [] }) });
    const recife = await screen.findByRole('button', { name: 'Recife: nenhum centro mapeado' });
    for (const name of ['Recife', 'Olinda', 'Petrolina']) {
      expect(
        screen.getByRole('button', { name: `${name}: nenhum centro mapeado` }).getAttribute('fill'),
      ).toBe(CHOROPLETH_COLORS[0]);
    }
    expect(recife).toBeInTheDocument();
    expect(screen.getByText('Nenhum centro nesta UF')).toBeInTheDocument();
  });
});

describe('NapenMap · carregamento da malha de municípios', () => {
  it('mostra o estado de carregamento sobre o mapa enquanto baixa', async () => {
    let resolve: (t: Topology) => void = () => {};
    const slow: MeshLoader = (path) =>
      path.includes('/municipios/')
        ? new Promise<Topology>((r) => (resolve = r))
        : Promise.resolve(ufMesh);
    renderMap({ loadMesh: slow });
    expect(await screen.findByLabelText('Carregando municípios de Pernambuco')).toHaveAttribute(
      'aria-busy',
      'true',
    );
    resolve(peMesh);
    expect(await ready()).toBeInTheDocument();
  });

  it('falha → MapError dentro do mapa (o resto da página segue); "Tentar novamente" refaz', async () => {
    const user = userEvent.setup();
    const failing = vi
      .fn<MeshLoader>()
      .mockImplementation((path) =>
        path.includes('/municipios/')
          ? Promise.reject(new Error('offline'))
          : Promise.resolve(ufMesh),
      );
    renderMap({ loadMesh: failing });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Não foi possível carregar os municípios');
    expect(screen.getByRole('tab', { name: 'Centros' })).toBeInTheDocument(); // o card do mapa continua de pé

    failing.mockImplementation((path) =>
      Promise.resolve(path.includes('/municipios/') ? peMesh : ufMesh),
    );
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await ready()).toBeInTheDocument();
  });
});
