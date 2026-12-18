import { act, renderHook, waitFor } from '@testing-library/react';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';

import {
  useCenterDrawer,
  useDashboardFilters,
  useDashboardView,
  useDirectoryState,
  useMapState,
} from './url-state';

function setup<T>(hook: () => T, search = '') {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  const wrapper = withNuqsTestingAdapter({ searchParams: search, onUrlUpdate, hasMemory: true });
  const view = renderHook(hook, { wrapper });
  const lastUrl = () => onUrlUpdate.mock.calls.at(-1)?.[0];
  /** Executa a ação e espera o nuqs gravar na URL (as atualizações são agrupadas, assíncronas). */
  const change = async (action: () => unknown) => {
    const before = onUrlUpdate.mock.calls.length;
    await act(async () => {
      action();
    });
    await waitFor(() => expect(onUrlUpdate.mock.calls.length).toBeGreaterThan(before));
  };
  return { ...view, onUrlUpdate, lastUrl, change };
}

describe('useDashboardFilters: leitura', () => {
  it('lê os filtros da URL, na ordem do enum e sem valores inválidos', async () => {
    const { result } = setup(
      () => useDashboardFilters(),
      '?states=SP,PE&types=HOSPITAL&q=ufpe&verified=1',
    );
    expect(result.current.filters).toEqual({
      states: ['PE', 'SP'],
      types: ['HOSPITAL'],
      q: 'ufpe',
      verified: true,
    });
    expect(result.current.activeCount).toBe(4);
  });

  it('os parsers rejeitam valores fora do enum: states=XX resulta em nenhum filtro', async () => {
    const { result } = setup(
      () => useDashboardFilters(),
      '?states=XX&modalities=laser&conditions=zzz',
    );
    expect(result.current.filters.states).toBeUndefined();
    expect(result.current.filters.modalities).toBeUndefined();
    expect(result.current.filters.conditions).toBeUndefined();
    expect(result.current.activeCount).toBe(0);
  });

  it('states=PE,XX mantém só PE', async () => {
    const { result } = setup(() => useDashboardFilters(), '?states=PE,XX');
    expect(result.current.filters.states).toEqual(['PE']);
  });
});

describe('useDashboardFilters: escrita', () => {
  it("toggle('states','PE') adiciona PE; a segunda chamada remove", async () => {
    const { result, lastUrl, change } = setup(() => useDashboardFilters());
    await change(() => result.current.toggle('states', 'PE'));
    expect(result.current.filters.states).toEqual(['PE']);
    expect(lastUrl()?.searchParams.get('states')).toBe('PE');
    await change(() => result.current.toggle('states', 'PE'));
    expect(result.current.filters.states).toBeUndefined();
    expect(lastUrl()?.searchParams.has('states')).toBe(false);
  });

  it('toggle mantém a ordem do enum na URL (estável para cache e compartilhamento)', async () => {
    const { result, lastUrl, change } = setup(() => useDashboardFilters(), '?states=SP');
    await change(() => result.current.toggle('states', 'PE'));
    expect(lastUrl()?.searchParams.get('states')).toBe('PE,SP');
  });

  it('qualquer toggle reinicia page para 1 (remove o param)', async () => {
    const { result, lastUrl, change } = setup(
      () => useDashboardFilters(),
      '?page=3&tab=professionals',
    );
    await change(() => result.current.toggle('types', 'HOSPITAL'));
    expect(lastUrl()?.searchParams.has('page')).toBe(false);
    expect(lastUrl()?.searchParams.get('tab')).toBe('professionals');
  });

  it('filtros usam history "replace" e shallow:false (os dados vêm do servidor)', async () => {
    const { result, lastUrl, change } = setup(() => useDashboardFilters());
    await change(() => result.current.toggle('modalities', 'rTMS'));
    expect(lastUrl()?.options.history).toBe('replace');
    expect(lastUrl()?.options.shallow).toBe(false);
  });

  it('setQ grava a busca e vazio remove; também reinicia page', async () => {
    const { result, lastUrl, change } = setup(() => useDashboardFilters(), '?page=2');
    await change(() => result.current.setQ('ufpe'));
    expect(lastUrl()?.searchParams.get('q')).toBe('ufpe');
    expect(lastUrl()?.searchParams.has('page')).toBe(false);
    await change(() => result.current.setQ('   '));
    expect(lastUrl()?.searchParams.has('q')).toBe(false);
  });

  it('set aplica vários filtros de uma vez; arrays vazios removem a chave', async () => {
    const { result, lastUrl, change } = setup(() => useDashboardFilters(), '?states=PE');
    await change(() => result.current.set({ regions: ['Sul'], states: [], verified: true }));
    const params = lastUrl()?.searchParams;
    expect(params?.get('regions')).toBe('Sul');
    expect(params?.has('states')).toBe(false);
    expect(params?.get('verified')).toBe('1');
  });

  it('clear() remove todos os filtros e PRESERVA a aba (e zera a página)', async () => {
    const { result, lastUrl, change } = setup(
      () => useDashboardFilters(),
      '?states=PE,SP&q=ufpe&verified=1&tab=professionals&page=4&mapMetric=equipment',
    );
    await change(() => result.current.clear());
    const params = lastUrl()?.searchParams;
    expect([...(params?.keys() ?? [])].sort()).toEqual(['mapMetric', 'tab']);
    expect(params?.get('tab')).toBe('professionals');
    expect(result.current.activeCount).toBe(0);
  });

  it('conditions usa ids da taxonomia e a ordem da taxonomia', async () => {
    const { result, lastUrl, change } = setup(() => useDashboardFilters(), '?conditions=tdah');
    await change(() => result.current.toggle('conditions', 'avc'));
    expect(lastUrl()?.searchParams.get('conditions')).toBe('avc,tdah');
  });
});

describe('useDirectoryState', () => {
  it('padrões: centers, página 1, 20 por página', async () => {
    const { result } = setup(() => useDirectoryState());
    expect(result.current).toMatchObject({ tab: 'centers', page: 1, pageSize: 20 });
    expect(result.current.sort).toBeNull();
  });

  it('trocar de aba reinicia page e sort', async () => {
    const { result, lastUrl, change } = setup(
      () => useDirectoryState(),
      '?tab=centers&page=3&sort=name:desc',
    );
    await change(() => result.current.setTab('professionals'));
    const params = lastUrl()?.searchParams;
    expect(params?.get('tab')).toBe('professionals');
    expect(params?.has('page')).toBe(false);
    expect(params?.has('sort')).toBe(false);
  });

  it('a aba padrão (centers) não aparece na URL', async () => {
    const { result, lastUrl, change } = setup(() => useDirectoryState(), '?tab=equipments');
    await change(() => result.current.setTab('centers'));
    expect(lastUrl()?.searchParams.has('tab')).toBe(false);
  });

  it('setPage e setSort; setSort reinicia a página', async () => {
    const { result, lastUrl, change } = setup(() => useDirectoryState(), '?page=2');
    await change(() => result.current.setPage(5));
    expect(lastUrl()?.searchParams.get('page')).toBe('5');
    await change(() => result.current.setSort('name:desc'));
    expect(lastUrl()?.searchParams.get('sort')).toBe('name:desc');
    expect(lastUrl()?.searchParams.has('page')).toBe(false);
  });

  it('aba inválida na URL cai em centers', async () => {
    const { result } = setup(() => useDirectoryState(), '?tab=xyz');
    expect(result.current.tab).toBe('centers');
  });
});

describe('useCenterDrawer', () => {
  it('abrir o drawer usa history "push"; fechar usa "replace" e remove o param', async () => {
    const { result, lastUrl, change } = setup(() => useCenterDrawer());
    expect(result.current.centerId).toBeNull();
    await change(() => result.current.open('ctr_0012'));
    expect(lastUrl()?.searchParams.get('center')).toBe('ctr_0012');
    expect(lastUrl()?.options.history).toBe('push');
    expect(result.current.centerId).toBe('ctr_0012');
    await change(() => result.current.close());
    expect(lastUrl()?.searchParams.has('center')).toBe(false);
    expect(lastUrl()?.options.history).toBe('replace');
  });
});

describe('useMapState', () => {
  it('o nível é derivado de states: exatamente 1 UF → "state"', async () => {
    expect(setup(() => useMapState()).result.current.level).toBe('brazil');
    expect(setup(() => useMapState(), '?states=PE,SP').result.current.level).toBe('brazil');
    const one = setup(() => useMapState(), '?states=PE').result.current;
    expect(one.level).toBe('state');
    expect(one.focusedUf).toBe('PE');
  });

  it("enterState('PE') grava states=PE com push e reinicia a página", async () => {
    const { result, lastUrl, change } = setup(() => useMapState(), '?page=3');
    await change(() => result.current.enterState('PE'));
    expect(lastUrl()?.searchParams.get('states')).toBe('PE');
    expect(lastUrl()?.searchParams.has('page')).toBe(false);
    expect(lastUrl()?.options.history).toBe('push');
    expect(result.current.level).toBe('state');
  });

  it('exitToBrazil() remove states (push) e preserva os outros filtros', async () => {
    const { result, lastUrl, change } = setup(() => useMapState(), '?states=PE&types=HOSPITAL');
    await change(() => result.current.exitToBrazil());
    expect(lastUrl()?.searchParams.has('states')).toBe(false);
    expect(lastUrl()?.searchParams.get('types')).toBe('HOSPITAL');
    expect(lastUrl()?.options.history).toBe('push');
    expect(result.current.level).toBe('brazil');
  });

  it("setMetric('equipment') grava mapMetric (shallow); 'centers' (padrão) remove o param", async () => {
    const { result, lastUrl, change } = setup(() => useMapState());
    expect(result.current.metric).toBe('centers');
    await change(() => result.current.setMetric('equipment'));
    expect(lastUrl()?.searchParams.get('mapMetric')).toBe('equipment');
    expect(lastUrl()?.options.shallow).toBe(true);
    await change(() => result.current.setMetric('centers'));
    expect(lastUrl()?.searchParams.has('mapMetric')).toBe(false);
  });

  it('mapMetric inválido na URL cai no padrão', async () => {
    const { result } = setup(() => useMapState(), '?mapMetric=lixo');
    expect(result.current.metric).toBe('centers');
  });
});

describe('useDashboardView', () => {
  it('padrão é "mapa"; setView grava ?view= com history push e limpa ao voltar ao padrão', async () => {
    const { result, lastUrl, change } = setup(() => useDashboardView());
    expect(result.current.view).toBe('mapa');

    await change(() => result.current.setView('estatisticas'));
    expect(result.current.view).toBe('estatisticas');
    expect(lastUrl()?.searchParams.get('view')).toBe('estatisticas');
    expect(lastUrl()?.options.history).toBe('push');

    await change(() => result.current.setView('mapa'));
    expect(result.current.view).toBe('mapa');
    expect(lastUrl()?.searchParams.has('view')).toBe(false);
  });
});
