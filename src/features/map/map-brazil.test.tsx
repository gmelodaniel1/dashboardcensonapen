import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import type { Topology } from 'topojson-specification';
import { describe, expect, it, vi } from 'vitest';

import ufMeshJson from '../../../test/fixtures/geo/br-uf.topo.json';
import type { MapDTO } from '@/domain/schemas/dtos';
import { UF } from '@/domain/schemas/enums';

import { CHOROPLETH_COLORS } from './geo/colors';
import type { MeshLoader } from './geo/load-mesh';
import { MapError } from './MapError';
import { NapenMap } from './NapenMap';

const ufMesh = ufMeshJson as unknown as Topology;
const okLoader: MeshLoader = () => Promise.resolve(ufMesh);

const area = (centers: number, professionals: number, equipmentUnits: number) => ({
  centers,
  professionals,
  equipmentUnits,
});

/** MapDTO de teste: PE 12/48/31 (15% de 80 centros), RN 3, SP 18; o resto zerado. */
function mapFixture(overrides: Partial<MapDTO> = {}): MapDTO {
  const values: Record<string, ReturnType<typeof area>> = {
    PE: area(12, 48, 31),
    RN: area(3, 9, 5),
    SP: area(18, 70, 40),
  };
  return {
    national: area(80, 300, 847),
    states: UF.options.map((uf) => ({
      uf,
      ...(values[uf] ?? area(0, 0, 0)),
      byLegalNature:
        uf === 'PE'
          ? { PUBLICO: 7, PRIVADO: 4, FILANTROPICO: 1, MISTO: 0 }
          : { PUBLICO: 0, PRIVADO: 0, FILANTROPICO: 0, MISTO: 0 },
      topModalities: uf === 'PE' ? (['tDCS', 'rTMS', 'FES'] as const).map((m) => m) : [],
      shareOfNationalCenters: (values[uf]?.centers ?? 0) / 80,
    })),
    focus: null,
    markers: [],
    centersWithoutCoordinates: 2,
    ...overrides,
  };
}

function renderMap(
  opts: {
    search?: string;
    map?: MapDTO;
    loadMesh?: MeshLoader;
    selected?: readonly (typeof UF.options)[number][];
  } = {},
) {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  const wrapper = withNuqsTestingAdapter({
    searchParams: opts.search ?? '',
    onUrlUpdate,
    hasMemory: true,
  });
  const view = render(
    <NapenMap
      map={opts.map ?? mapFixture()}
      selectedStates={opts.selected ?? []}
      loadMesh={opts.loadMesh ?? okLoader}
    />,
    { wrapper },
  );
  const lastParams = () => onUrlUpdate.mock.calls.at(-1)?.[0].searchParams;
  return { ...view, onUrlUpdate, lastParams };
}

describe('NapenMap · nível Brasil', () => {
  it('mostra "carregando" e depois um <path> por UF da malha, com aria-label "UF: n centros"', async () => {
    renderMap();
    expect(screen.queryByRole('group', { name: /mapa do brasil/i })).toBeNull();
    expect(
      await screen.findByRole('button', { name: 'Pernambuco: 12 centros' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Rio Grande do Norte: 3 centros' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'São Paulo: 18 centros' })).toBeInTheDocument();
    expect(
      screen.getAllByRole('button').filter((b) => b.tagName.toLowerCase() === 'path'),
    ).toHaveLength(3);
  });

  it('cada UF é focável (tabIndex 0) e colorida pela faixa do indicador (maior valor = faixa mais escura)', async () => {
    renderMap();
    const pe = await screen.findByRole('button', { name: 'Pernambuco: 12 centros' });
    const sp = screen.getByRole('button', { name: 'São Paulo: 18 centros' });
    expect(pe).toHaveAttribute('tabindex', '0');
    expect(sp.getAttribute('fill')).toBe(CHOROPLETH_COLORS[5]);
    expect(pe.getAttribute('fill')).not.toBe(sp.getAttribute('fill'));
  });

  it('desenha rótulos "UF ▪ valor" e a caixa "Brasil" com o total nacional', async () => {
    renderMap();
    await screen.findByRole('button', { name: 'São Paulo: 18 centros' });
    expect(screen.getByText('SP ▪ 18')).toBeInTheDocument();
    expect(screen.getByTestId('national-badge')).toHaveTextContent('80');
  });

  it('legenda com o nome do indicador e aviso de centros sem coordenadas', async () => {
    renderMap();
    await screen.findByRole('button', { name: 'São Paulo: 18 centros' });
    expect(screen.getByRole('list', { name: 'Legenda: Centros' })).toBeInTheDocument();
    expect(screen.getByText('2 centros sem coordenadas')).toBeInTheDocument();
  });
});

describe('NapenMap · abas do indicador', () => {
  it('trocar para "Equipamentos" grava mapMetric (shallow), muda rótulos, cores e legenda sem nova requisição', async () => {
    const loader = vi.fn(okLoader);
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderMap({ loadMesh: loader });
    await screen.findByRole('button', { name: 'Pernambuco: 12 centros' });

    await user.click(screen.getByRole('tab', { name: 'Equipamentos' }));
    expect(
      await screen.findByRole('button', { name: 'Pernambuco: 31 equipamentos' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('mapMetric')).toBe('equipment');
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].options.shallow).toBe(true);
    expect(screen.getByRole('list', { name: 'Legenda: Equipamentos' })).toBeInTheDocument();
    expect(screen.getByText('SP ▪ 40')).toBeInTheDocument();
    expect(loader).toHaveBeenCalledTimes(1); // a malha foi baixada só uma vez
  });

  it('a aba Profissionais usa o número de profissionais; o padrão (Centros) vem selecionado', async () => {
    const user = userEvent.setup();
    renderMap();
    await screen.findByRole('button', { name: 'Pernambuco: 12 centros' });
    expect(screen.getByRole('tab', { name: 'Centros' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'Profissionais' }));
    expect(
      await screen.findByRole('button', { name: 'Pernambuco: 48 profissionais' }),
    ).toBeInTheDocument();
  });

  it('o mapMetric da URL define a aba inicial', async () => {
    renderMap({ search: '?mapMetric=professionals' });
    expect(
      await screen.findByRole('button', { name: 'Pernambuco: 48 profissionais' }),
    ).toBeInTheDocument();
  });
});

describe('NapenMap · cartão da UF', () => {
  it('hover em PE mostra centros, % do país, profissionais, equipamentos, natureza e modalidades', async () => {
    const user = userEvent.setup();
    renderMap();
    await user.hover(await screen.findByRole('button', { name: 'Pernambuco: 12 centros' }));
    const card = await screen.findByRole('status', { name: 'Resumo de Pernambuco' });
    expect(card).toHaveTextContent('Pernambuco');
    expect(card).toHaveTextContent('12 centros');
    expect(card).toHaveTextContent('15% do país');
    expect(card).toHaveTextContent('48 profissionais · 31 equipamentos');
    expect(card).toHaveTextContent('Públicos 7 · Privados 4 · Filantrópicos 1');
    expect(card).toHaveTextContent(
      'Principais modalidades: ETCC / tDCS, EMT / rTMS, Est. elétrica periférica / FES',
    );
    expect(card).toHaveTextContent('Clique para ver os municípios');
  });

  it('no mouse o cartão não captura o ponteiro (ele cobre AC/RR/AP e roubaria o hover)', async () => {
    const user = userEvent.setup();
    renderMap();
    await user.hover(await screen.findByRole('button', { name: 'Pernambuco: 12 centros' }));
    const card = await screen.findByRole('status', { name: 'Resumo de Pernambuco' });
    expect(card.parentElement).toHaveClass('pointer-events-none');
  });

  it('o foco por teclado também abre o cartão, e Esc fecha', async () => {
    const user = userEvent.setup();
    renderMap();
    const pe = await screen.findByRole('button', { name: 'Pernambuco: 12 centros' });
    pe.focus();
    expect(await screen.findByRole('status', { name: 'Resumo de Pernambuco' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('status', { name: /resumo de/i })).toBeNull();
  });

  it('sair com o mouse fecha o cartão', async () => {
    const user = userEvent.setup();
    renderMap();
    const pe = await screen.findByRole('button', { name: 'Pernambuco: 12 centros' });
    await user.hover(pe);
    expect(await screen.findByRole('status', { name: /resumo de/i })).toBeInTheDocument();
    await user.unhover(pe);
    expect(screen.queryByRole('status', { name: /resumo de/i })).toBeNull();
  });

  it('D31: a nota de atuação em mais de um estado aparece quando a soma das UFs passa do total nacional', async () => {
    const user = userEvent.setup();
    // PE 48 + RN 9 + SP 70 = 127 > 120 (total nacional de profissionais)
    renderMap({ map: mapFixture({ national: area(80, 120, 847) }) });
    await user.hover(await screen.findByRole('button', { name: 'Pernambuco: 12 centros' }));
    expect(
      await screen.findByText(/atuação em mais de um estado contam em cada um/i),
    ).toBeInTheDocument();
  });

  it('sem pessoas em mais de um estado, a nota não aparece', async () => {
    const user = userEvent.setup();
    renderMap({ map: mapFixture({ national: area(80, 127, 847) }) });
    await user.hover(await screen.findByRole('button', { name: 'Pernambuco: 12 centros' }));
    await screen.findByRole('status', { name: /resumo de/i });
    expect(screen.queryByText(/atuação em mais de um estado/i)).toBeNull();
  });
});

describe('NapenMap · navegação para o estado', () => {
  it('clicar em PE chama enterState: states=PE na URL (push) e página reiniciada', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderMap({ search: '?page=3' });
    await user.click(await screen.findByRole('button', { name: 'Pernambuco: 12 centros' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('states')).toBe('PE');
    expect(lastParams()?.has('page')).toBe(false);
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].options.history).toBe('push');
  });

  it('Enter com o foco em PE também entra no estado', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderMap();
    (await screen.findByRole('button', { name: 'Pernambuco: 12 centros' })).focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('states')).toBe('PE');
  });

  it('clicar na caixa lateral de uma UF também entra no estado', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderMap();
    await screen.findByRole('button', { name: 'Pernambuco: 12 centros' });
    await user.click(document.querySelector('[data-callout="PE"]') as Element);
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('states')).toBe('PE');
  });
});

describe('NapenMap · caixas laterais (UFs callout)', () => {
  it('há caixas só para as UFs callout presentes na malha (PE e RN; SP não é callout)', async () => {
    renderMap();
    await screen.findByRole('button', { name: 'Pernambuco: 12 centros' });
    const boxes = [...document.querySelectorAll('[data-callout]')].map((el) =>
      el.getAttribute('data-callout'),
    );
    expect(boxes.sort()).toEqual(['PE', 'RN']);
  });

  it('as UFs com caixa lateral não têm rótulo central; as demais têm', async () => {
    renderMap();
    await screen.findByRole('button', { name: 'Pernambuco: 12 centros' });
    expect(screen.queryByText('PE ▪ 12')).toBeNull();
    expect(screen.getByText('SP ▪ 18')).toBeInTheDocument();
    expect(screen.getByTestId('callouts')).toHaveTextContent('PE 12');
  });
});

describe('NapenMap · UFs selecionadas', () => {
  it('com 2+ UFs em states, as não selecionadas ficam esmaecidas', async () => {
    renderMap({ selected: ['PE', 'SP'] });
    await screen.findByRole('button', { name: 'Pernambuco: 12 centros' });
    expect(screen.getByRole('button', { name: 'Pernambuco: 12 centros' })).toHaveAttribute(
      'opacity',
      '1',
    );
    expect(screen.getByRole('button', { name: 'São Paulo: 18 centros' })).toHaveAttribute(
      'opacity',
      '1',
    );
    expect(screen.getByRole('button', { name: 'Rio Grande do Norte: 3 centros' })).toHaveAttribute(
      'opacity',
      '0.25',
    );
  });

  it('sem seleção (ou com 1), nada fica esmaecido no nível Brasil', async () => {
    renderMap({ selected: [] });
    await screen.findByRole('button', { name: 'Pernambuco: 12 centros' });
    for (const b of screen
      .getAllByRole('button')
      .filter((el) => el.tagName.toLowerCase() === 'path')) {
      expect(b).toHaveAttribute('opacity', '1');
    }
  });
});

describe('NapenMap · toque (sem hover)', () => {
  it('o 1º toque abre o cartão com "Ver estado" e NÃO navega; o botão navega', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderMap();
    const pe = await screen.findByRole('button', { name: 'Pernambuco: 12 centros' });

    fireEvent.pointerDown(pe, { pointerType: 'touch' });
    fireEvent.click(pe);
    expect(await screen.findByRole('status', { name: 'Resumo de Pernambuco' })).toBeInTheDocument();
    expect(onUrlUpdate).not.toHaveBeenCalled();
    expect(screen.queryByText('Clique para ver os municípios')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Ver estado' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('states')).toBe('PE');
  });

  it('o 2º toque na mesma UF também entra no estado', async () => {
    const { onUrlUpdate, lastParams } = renderMap();
    const pe = await screen.findByRole('button', { name: 'Pernambuco: 12 centros' });
    fireEvent.pointerDown(pe, { pointerType: 'touch' });
    fireEvent.click(pe);
    expect(onUrlUpdate).not.toHaveBeenCalled();
    fireEvent.pointerDown(pe, { pointerType: 'touch' });
    fireEvent.click(pe);
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('states')).toBe('PE');
  });
});

describe('NapenMap · falha ao carregar a malha', () => {
  it('mostra MapError com "Tentar novamente", que refaz o carregamento', async () => {
    const user = userEvent.setup();
    const loader = vi
      .fn<MeshLoader>()
      .mockRejectedValueOnce(new Error('rede caiu'))
      .mockResolvedValue(ufMesh);
    renderMap({ loadMesh: loader });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Não foi possível carregar o mapa');
    // o resto do card segue funcionando: as abas continuam disponíveis
    expect(screen.getByRole('tab', { name: 'Equipamentos' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(
      await screen.findByRole('button', { name: 'Pernambuco: 12 centros' }),
    ).toBeInTheDocument();
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('MapError isolado chama onRetry', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<MapError onRetry={onRetry} />);
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
