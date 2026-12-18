import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { render, screen } from '@testing-library/react';
import { withNuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { Topology } from 'topojson-specification';
import { describe, expect, it } from 'vitest';

import { buildIndex } from '@/server/engine/dataset-index';
import { computeMap } from '@/server/engine/map';
import { generateDataset } from '@/server/repositories/mock/generator';

import type { MeshLoader } from './geo/load-mesh';
import { NapenMap } from './NapenMap';

// Proxy automatizado do critério "MG (~850 municípios) renderiza sem travar" (SPEC §19). Mede a
// montagem do React no jsdom; o perfil de pintura no navegador continua sendo uma checagem manual.
const read = (path: string) =>
  JSON.parse(readFileSync(join(process.cwd(), path), 'utf8')) as Topology;
const loader: MeshLoader = (path) => Promise.resolve(read(`public${path}`));

describe('nível Estado de MG (853 municípios)', () => {
  it('monta todos os municípios em tempo razoável', { retry: 2 }, async () => {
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

    const map = computeMap(buildIndex(generateDataset({ seed: 2018 })), { states: ['MG'] });
    const start = performance.now();
    const { container } = render(<NapenMap map={map} selectedStates={['MG']} loadMesh={loader} />, {
      wrapper: withNuqsTestingAdapter({ searchParams: '?states=MG' }),
    });
    await screen.findByRole('group', { name: /mapa de minas gerais/i });
    const elapsed = performance.now() - start;

    expect(container.querySelectorAll('path[data-cod]')).toHaveLength(853);
    expect(elapsed).toBeLessThan(5000); // 100 ms no navegador × folga enorme para o jsdom
  });
});
