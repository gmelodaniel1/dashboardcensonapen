import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { render, screen, waitFor } from '@testing-library/react';
import { withNuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { Topology } from 'topojson-specification';
import { describe, expect, it } from 'vitest';

import type { MapDTO } from '@/domain/schemas/dtos';

import { buildIndex } from '@/server/engine/dataset-index';
import { computeMap } from '@/server/engine/map';
import { generateDataset } from '@/server/repositories/mock/generator';

import { CHOROPLETH_COLORS } from './geo/colors';
import type { MeshLoader } from './geo/load-mesh';
import { NapenMap } from './NapenMap';

// Smoke test com a malha REAL das 27 UFs (public/geo) e os dados do mock gerado (80 centros).
const realMesh = JSON.parse(
  readFileSync(join(process.cwd(), 'public/geo/br-uf.topo.json'), 'utf8'),
) as Topology;
const read = (path: string) =>
  JSON.parse(readFileSync(join(process.cwd(), path), 'utf8')) as Topology;
const loader: MeshLoader = (path) =>
  Promise.resolve(path.includes('/municipios/') ? read(`public${path}`) : realMesh);

describe('NapenMap com a malha real do IBGE', () => {
  it('desenha as 27 UFs, as 8 caixas laterais e rótulos, sem coordenadas inválidas', async () => {
    const index = buildIndex(generateDataset({ seed: 2018 }));
    const map = computeMap(index, {});

    const { container } = render(<NapenMap map={map} selectedStates={[]} loadMesh={loader} />, {
      wrapper: withNuqsTestingAdapter({ searchParams: '' }),
    });
    await screen.findByRole('group', { name: /mapa do brasil/i });

    const paths = [...container.querySelectorAll('path[data-uf]')];
    expect(paths).toHaveLength(27);
    for (const path of paths) expect((path.getAttribute('d') ?? '').length).toBeGreaterThan(20);

    expect(container.querySelectorAll('[data-callout]')).toHaveLength(8);
    // 19 UFs sem caixa lateral têm rótulo central "UF ▪ valor"
    expect(screen.getAllByText(/^[A-Z]{2} ▪ \d+$/)).toHaveLength(19);

    // nenhuma posição calculada pode virar NaN/Infinity (centróides, linhas-guia, caminhos)
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);

    // SP é a UF com mais centros no mock: deve estar na faixa mais escura
    const sp = screen.getByRole('button', { name: 'São Paulo: 10 centros' });
    expect(sp.getAttribute('fill')).toBe(CHOROPLETH_COLORS[5]);
  });

  it('nível Estado com a malha real de PE: 185 municípios, pontos dos centros e zoom enquadrado', async () => {
    const index = buildIndex(generateDataset({ seed: 2018 }));
    const map: MapDTO = computeMap(index, { states: ['PE'] });
    expect(map.focus?.uf).toBe('PE');

    // sem animação: o mapa já nasce enquadrado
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

    const { container } = render(<NapenMap map={map} selectedStates={['PE']} loadMesh={loader} />, {
      wrapper: withNuqsTestingAdapter({ searchParams: '?states=PE' }),
    });
    await screen.findByRole('group', { name: /mapa de pernambuco por município/i });

    expect(container.querySelectorAll('path[data-cod]')).toHaveLength(185);
    expect(container.querySelectorAll('[data-dimmed-uf]')).toHaveLength(26);
    expect(container.querySelectorAll('[data-center]').length).toBe(
      map.markers.filter((m) => m.stateCode === 'PE').length,
    );
    for (const m of map.focus?.municipalities ?? []) {
      expect(container.querySelector(`path[data-cod="${m.ibgeCode}"]`), m.name).not.toBeNull();
    }
    await waitFor(() => {
      const scale = Number(
        /scale\(([\d.]+)\)/.exec(
          screen.getByTestId('zoom-group').getAttribute('transform') ?? '',
        )?.[1],
      );
      expect(scale).toBeGreaterThan(3);
    });
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
  });
});
