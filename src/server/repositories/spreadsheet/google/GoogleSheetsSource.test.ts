import { describe, expect, it, vi } from 'vitest';

import { RepositoryError } from '@/server/repositories/INapenDataRepository';

import { GoogleSheetsSource, type GoogleSheetsSourceOptions } from './GoogleSheetsSource';

const EMAIL = 'leitor@projeto.iam.gserviceaccount.com';
const TOKEN = 'ya29.token-de-teste-secreto';

interface Call {
  url: URL;
  init: RequestInit | undefined;
}

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

/** Responde em sequência; cada item é uma Response ou uma função que devolve uma. */
function fakeFetch(...responses: (Response | (() => Response))[]) {
  const calls: Call[] = [];
  const fn = vi.fn((input: URL | RequestInfo, init?: RequestInit) => {
    calls.push({ url: new URL(String(input)), init });
    const next = responses.shift();
    if (next === undefined) throw new Error('fetch chamado além do previsto');
    return Promise.resolve(typeof next === 'function' ? next() : next);
  });
  return { fn: fn as unknown as typeof fetch, calls };
}

function makeSource(
  fetchImpl: typeof fetch,
  extra: Partial<GoogleSheetsSourceOptions> = {},
): GoogleSheetsSource {
  return new GoogleSheetsSource({
    sheetId: 'ID_DA_PLANILHA',
    serviceAccountEmail: EMAIL,
    privateKey: 'nao-usada',
    fetch: fetchImpl,
    getAccessToken: () => Promise.resolve(TOKEN),
    retryDelayMs: 0,
    ...extra,
  });
}

const authOf = (call: Call | undefined): string | null =>
  new Headers(call?.init?.headers).get('Authorization');

describe('GoogleSheetsSource.getRevision', () => {
  it('chama files.get do Drive com os campos certos e o Bearer', async () => {
    const { fn, calls } = fakeFetch(
      jsonResponse({ version: '42', modifiedTime: '2026-11-12T10:00:00.000Z' }),
    );
    const revision = await makeSource(fn).getRevision();

    expect(revision).toEqual({ revision: '42', modifiedAt: '2026-11-12T10:00:00.000Z' });
    const url = calls[0]?.url;
    expect(`${url?.origin}${url?.pathname}`).toBe(
      'https://www.googleapis.com/drive/v3/files/ID_DA_PLANILHA',
    );
    expect(url?.searchParams.get('fields')).toBe('version,modifiedTime');
    expect(url?.searchParams.get('supportsAllDrives')).toBe('true');
    expect(authOf(calls[0])).toBe(`Bearer ${TOKEN}`);
  });

  it('resposta sem version/modifiedTime → RepositoryError', async () => {
    const { fn } = fakeFetch(jsonResponse({ foo: 1 }));
    await expect(makeSource(fn).getRevision()).rejects.toBeInstanceOf(RepositoryError);
  });
});

describe('GoogleSheetsSource.readTabs', () => {
  const metadata = (...titles: string[]) =>
    jsonResponse({ sheets: titles.map((title) => ({ properties: { title } })) });

  it('lista as abas e faz UM batchGet com todas elas, valores formatados', async () => {
    const { fn, calls } = fakeFetch(
      metadata('Centros', 'Profissionais', 'LEIA-ME'),
      jsonResponse({
        valueRanges: [
          { values: [['id', 'nome'], ['c1', 'Lab A'], [], ['c3', 'Lab C']] },
          { values: [['id']] },
        ],
      }),
    );
    const tabs = await makeSource(fn).readTabs(['Centros', 'Profissionais', 'Vinculos']);

    expect(calls).toHaveLength(2);
    const meta = calls[0]?.url;
    expect(meta?.pathname).toBe('/v4/spreadsheets/ID_DA_PLANILHA');
    expect(meta?.searchParams.get('fields')).toBe('sheets.properties.title');

    const batch = calls[1]?.url;
    expect(batch?.pathname).toBe('/v4/spreadsheets/ID_DA_PLANILHA/values:batchGet');
    expect(batch?.searchParams.getAll('ranges')).toEqual(["'Centros'", "'Profissionais'"]);
    expect(batch?.searchParams.get('valueRenderOption')).toBe('FORMATTED_VALUE');
    expect(batch?.searchParams.get('majorDimension')).toBe('ROWS');
    expect(authOf(calls[1])).toBe(`Bearer ${TOKEN}`);

    // números de linha como na planilha (cabeçalho = 1); linha em branco no meio mantém a posição
    expect(tabs).toEqual([
      {
        name: 'Centros',
        header: ['id', 'nome'],
        rows: [
          { rowNumber: 2, cells: ['c1', 'Lab A'] },
          { rowNumber: 3, cells: [] },
          { rowNumber: 4, cells: ['c3', 'Lab C'] },
        ],
      },
      { name: 'Profissionais', header: ['id'], rows: [] },
    ]);
  });

  it('aba inexistente é simplesmente omitida (o parser reporta a falta)', async () => {
    const { fn, calls } = fakeFetch(
      metadata('Centros'),
      jsonResponse({ valueRanges: [{ values: [['id']] }] }),
    );
    const tabs = await makeSource(fn).readTabs(['Centros', 'Servicos']);
    expect(tabs.map((t) => t.name)).toEqual(['Centros']);
    expect(calls[1]?.url.searchParams.getAll('ranges')).toEqual(["'Centros'"]);
  });

  it('casa o nome da aba ignorando caixa e acento, devolvendo o título real', async () => {
    const { fn, calls } = fakeFetch(
      metadata('centros', 'Vínculos'),
      jsonResponse({ valueRanges: [{ values: [['id']] }, { values: [['id_centro']] }] }),
    );
    const tabs = await makeSource(fn).readTabs(['Centros', 'Vinculos']);
    expect(tabs.map((t) => t.name)).toEqual(['centros', 'Vínculos']);
    expect(calls[1]?.url.searchParams.getAll('ranges')).toEqual(["'centros'", "'Vínculos'"]);
  });

  it('nenhuma aba do modelo existe → lista vazia, sem batchGet', async () => {
    const { fn, calls } = fakeFetch(metadata('Outra'));
    expect(await makeSource(fn).readTabs(['Centros'])).toEqual([]);
    expect(calls).toHaveLength(1);
  });

  it('aba vazia (sem "values") vira cabeçalho vazio', async () => {
    const { fn } = fakeFetch(metadata('Centros'), jsonResponse({ valueRanges: [{}] }));
    expect(await makeSource(fn).readTabs(['Centros'])).toEqual([
      { name: 'Centros', header: [], rows: [] },
    ]);
  });

  it('valores não textuais são convertidos para texto', async () => {
    const { fn } = fakeFetch(
      metadata('Centros'),
      jsonResponse({ valueRanges: [{ values: [['a'], [12, true, null]] }] }),
    );
    const [tab] = await makeSource(fn).readTabs(['Centros']);
    expect(tab?.rows[0]?.cells).toEqual(['12', 'true', '']);
  });
});

describe('GoogleSheetsSource · erros e novas tentativas (G16)', () => {
  const revisionOk = () => jsonResponse({ version: '7', modifiedTime: '2026-11-12T10:00:00Z' });

  it('429 e depois 200: 1 nova tentativa e sucesso', async () => {
    const { fn, calls } = fakeFetch(jsonResponse({ error: { message: 'cota' } }, 429), revisionOk);
    const revision = await makeSource(fn).getRevision();
    expect(revision.revision).toBe('7');
    expect(calls).toHaveLength(2);
    expect(calls[1]?.url.href).toBe(calls[0]?.url.href);
  });

  it('5xx duas vezes: desiste com RepositoryError (só 1 nova tentativa)', async () => {
    const { fn, calls } = fakeFetch(jsonResponse({}, 503), jsonResponse({}, 500));
    await expect(makeSource(fn).getRevision()).rejects.toBeInstanceOf(RepositoryError);
    expect(calls).toHaveLength(2);
  });

  it('403 não tenta de novo e orienta compartilhar com a conta de serviço', async () => {
    const { fn, calls } = fakeFetch(jsonResponse({ error: { message: 'sem permissão' } }, 403));
    const error = await makeSource(fn)
      .getRevision()
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RepositoryError);
    expect((error as Error).message).toContain(EMAIL);
    expect((error as Error).message).toMatch(/compartilh/i);
    expect(calls).toHaveLength(1);
  });

  it('404 orienta conferir o id da planilha', async () => {
    const { fn } = fakeFetch(jsonResponse({}, 404));
    await expect(makeSource(fn).getRevision()).rejects.toThrow(/NAPEN_SHEET_ID/);
  });

  it('falha de rede: 1 nova tentativa; persistindo, RepositoryError', async () => {
    const fn = vi.fn(() => Promise.reject(new TypeError('fetch failed')));
    await expect(makeSource(fn as unknown as typeof fetch).getRevision()).rejects.toBeInstanceOf(
      RepositoryError,
    );
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('timeout de 10 s por requisição (AbortSignal)', async () => {
    const { fn, calls } = fakeFetch(revisionOk);
    await makeSource(fn).getRevision();
    expect(calls[0]?.init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('falha ao obter o token → RepositoryError sem vazar a chave', async () => {
    const { fn } = fakeFetch();
    const source = makeSource(fn, {
      privateKey: 'CHAVE-PRIVADA-SECRETA',
      getAccessToken: () => Promise.reject(new Error('invalid_grant CHAVE-PRIVADA-SECRETA')),
    });
    const error = await source.getRevision().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RepositoryError);
    expect(String((error as Error).message)).not.toContain('CHAVE-PRIVADA-SECRETA');
  });

  it('nenhuma mensagem de erro contém o token', async () => {
    const { fn } = fakeFetch(jsonResponse({ error: { message: `falha ${TOKEN}` } }, 400));
    const error = await makeSource(fn)
      .getRevision()
      .catch((e: unknown) => e);
    expect((error as Error).message).not.toContain(TOKEN);
  });

  it('resposta que não é JSON → RepositoryError', async () => {
    const { fn } = fakeFetch(new Response('<html>', { status: 200 }));
    await expect(makeSource(fn).getRevision()).rejects.toBeInstanceOf(RepositoryError);
  });
});
