import { describe, expect, it } from 'vitest';

import { buildExportUrl } from './export-url';

describe('buildExportUrl', () => {
  it('filtros + aba + formato, nesta ordem', () => {
    expect(buildExportUrl({ states: ['PE'] }, 'professionals', 'csv')).toBe(
      '/api/v1/export?states=PE&tab=professionals&format=csv',
    );
  });

  it('sem filtros, só tab e format', () => {
    expect(buildExportUrl({}, 'centers', 'json')).toBe('/api/v1/export?tab=centers&format=json');
  });

  it('reutiliza serializeFilters: CSV nas listas, verified=1 e busca com acento codificada', () => {
    const url = buildExportUrl(
      { states: ['PE', 'SP'], q: 'São Paulo', verified: true, modalities: ['rTMS'] },
      'equipments',
      'csv',
    );
    const params = new URL(url, 'http://localhost').searchParams;
    expect(params.get('states')).toBe('PE,SP');
    expect(params.get('q')).toBe('São Paulo');
    expect(params.get('verified')).toBe('1');
    expect(params.get('modalities')).toBe('rTMS');
    expect(params.get('tab')).toBe('equipments');
    expect(params.get('format')).toBe('csv');
  });

  it('não leva paginação nem ordenação (o export é da aba inteira)', () => {
    const url = buildExportUrl({ types: ['HOSPITAL'] }, 'centers', 'csv');
    expect(url).not.toMatch(/page|pageSize|sort/);
  });
});
