import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const nav = vi.hoisted(() => ({ refresh: vi.fn() }));
const sonner = vi.hoisted(() => ({ success: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: nav.refresh }) }));
vi.mock('sonner', () => ({ toast: { success: sonner.success } }));

import { DataFreshnessWatcher } from './DataFreshnessWatcher';

let visibility: 'visible' | 'hidden' = 'visible';
const fetchMock = vi.fn();

function respondWith(version: string): void {
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify({ version, updatedAt: 'x', dataStale: false }), { status: 200 }),
  );
}
function setVisibility(value: 'visible' | 'hidden'): void {
  visibility = value;
  document.dispatchEvent(new Event('visibilitychange'));
}
/** Avança o relógio falso e deixa as promessas pendentes (fetch/json) terminarem. */
const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  visibility = 'visible';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  nav.refresh.mockReset();
  sonner.success.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('DataFreshnessWatcher', () => {
  it('consulta /api/v1/version a cada 30 s, sem cache HTTP', async () => {
    respondWith('v1');
    render(<DataFreshnessWatcher version="v1" />);
    expect(fetchMock).not.toHaveBeenCalled();

    await tick(30_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/version', { cache: 'no-store' });

    await tick(30_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('mesma versão → nada acontece', async () => {
    respondWith('v1');
    render(<DataFreshnessWatcher version="v1" />);
    await tick(60_000);
    expect(nav.refresh).not.toHaveBeenCalled();
    expect(sonner.success).not.toHaveBeenCalled();
  });

  it('versão diferente → router.refresh() e toast "Dados atualizados", uma única vez', async () => {
    respondWith('v2');
    render(<DataFreshnessWatcher version="v1" />);
    await tick(30_000);
    expect(nav.refresh).toHaveBeenCalledTimes(1);
    expect(sonner.success).toHaveBeenCalledWith('Dados atualizados');

    await tick(30_000); // ainda v2: já foi tratada
    expect(nav.refresh).toHaveBeenCalledTimes(1);
  });

  it('com a aba oculta não consulta; ao voltar a ficar visível consulta na hora', async () => {
    respondWith('v1');
    render(<DataFreshnessWatcher version="v1" />);
    setVisibility('hidden');
    await tick(120_000);
    expect(fetchMock).not.toHaveBeenCalled();

    respondWith('v3');
    setVisibility('visible');
    await tick(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(nav.refresh).toHaveBeenCalledTimes(1);

    await tick(30_000); // e o ritmo de 30 s recomeça
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('aba que já nasce oculta só começa a consultar quando ficar visível', async () => {
    visibility = 'hidden';
    respondWith('v1');
    render(<DataFreshnessWatcher version="v1" />);
    await tick(90_000);
    expect(fetchMock).not.toHaveBeenCalled();
    setVisibility('visible');
    await tick(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('erro de rede, status de erro ou corpo inválido → silencioso, e tenta de novo depois', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    render(<DataFreshnessWatcher version="v1" />);
    await tick(30_000);

    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 503 }));
    await tick(30_000);
    fetchMock.mockResolvedValueOnce(new Response('<html>', { status: 200 }));
    await tick(30_000);
    fetchMock.mockResolvedValueOnce(new Response('{"outra":1}', { status: 200 }));
    await tick(30_000);

    expect(nav.refresh).not.toHaveBeenCalled();
    expect(sonner.success).not.toHaveBeenCalled();

    respondWith('v9');
    await tick(30_000);
    expect(nav.refresh).toHaveBeenCalledTimes(1);
  });

  it('depois do refresh, a página chega com a versão nova e não repete o aviso', async () => {
    respondWith('v2');
    const { rerender } = render(<DataFreshnessWatcher version="v1" />);
    await tick(30_000);
    rerender(<DataFreshnessWatcher version="v2" />);
    await tick(60_000);
    expect(nav.refresh).toHaveBeenCalledTimes(1);
  });

  it('ao desmontar, para de consultar e remove o ouvinte', async () => {
    respondWith('v1');
    const { unmount } = render(<DataFreshnessWatcher version="v1" />);
    unmount();
    await tick(90_000);
    setVisibility('hidden');
    setVisibility('visible');
    await tick(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('não empilha consultas se a anterior ainda não terminou', async () => {
    let release: (r: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (release = resolve)));
    render(<DataFreshnessWatcher version="v1" />);
    await tick(90_000); // 3 rodadas com a 1ª ainda pendente
    expect(fetchMock).toHaveBeenCalledTimes(1);
    release(new Response(JSON.stringify({ version: 'v1' }), { status: 200 }));
    await tick(0);
  });
});
