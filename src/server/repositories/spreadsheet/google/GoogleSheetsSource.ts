import 'server-only';

import { JWT } from 'google-auth-library';

import { normalizeText } from '@/domain/text';
import { RepositoryError } from '@/server/repositories/INapenDataRepository';

import type { ISheetSource, SheetRevision, SheetTab } from '../ISheetSource';

// Acesso real ao Google (SPEC §16A.1): conta de serviço (JWT) + REST do Drive e do Sheets.
// Escopos somente leitura. Timeout de 10 s e 1 nova tentativa em 429/5xx/rede. Credenciais
// (token e chave) nunca entram em mensagens de erro.

const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets.readonly',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
];
const DRIVE_FILES = 'https://www.googleapis.com/drive/v3/files';
const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets';
const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_RETRY_DELAY_MS = 500;
const MAX_DETAIL_LENGTH = 200;

export interface GoogleSheetsSourceOptions {
  sheetId: string;
  serviceAccountEmail: string;
  /** Chave privada PEM; aceita `\n` escapados (como vem de variável de ambiente). */
  privateKey: string;
  /** Injetáveis para teste (sem rede). */
  fetch?: typeof fetch;
  getAccessToken?: () => Promise<string>;
  timeoutMs?: number;
  retryDelayMs?: number;
}

const sleep = (ms: number): Promise<void> =>
  ms <= 0 ? Promise.resolve() : new Promise((resolve) => setTimeout(resolve, ms));

const isRetryable = (status: number): boolean => status === 429 || status >= 500;

export class GoogleSheetsSource implements ISheetSource {
  private readonly fetchImpl: typeof fetch;
  private readonly getAccessToken: () => Promise<string>;
  private readonly timeoutMs: number;
  private readonly retryDelayMs: number;

  constructor(private readonly options: GoogleSheetsSourceOptions) {
    this.fetchImpl = options.fetch ?? fetch;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.retryDelayMs = options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
    this.getAccessToken = options.getAccessToken ?? this.defaultAccessToken();
  }

  async getRevision(): Promise<SheetRevision> {
    const url = new URL(`${DRIVE_FILES}/${encodeURIComponent(this.options.sheetId)}`);
    url.searchParams.set('fields', 'version,modifiedTime');
    url.searchParams.set('supportsAllDrives', 'true');
    const body = await this.getJson(url);

    const version = field(body, 'version');
    const modifiedTime = field(body, 'modifiedTime');
    if (typeof version !== 'string' || typeof modifiedTime !== 'string') {
      throw new RepositoryError('Resposta inesperada do Google Drive (sem version/modifiedTime).');
    }
    return { revision: version, modifiedAt: modifiedTime };
  }

  async readTabs(names: readonly string[]): Promise<SheetTab[]> {
    // Pedir uma aba que não existe faz o batchGet INTEIRO falhar (400). Por isso primeiro
    // listamos as abas reais e só pedimos as que existem; a falta é reportada pelo parser.
    const existing = await this.listTitles();
    let titles = names.flatMap((name) => {
      const found = existing.find((title) => normalizeText(title) === normalizeText(name));
      return found === undefined ? [] : [found];
    });
    // Se nenhuma aba canônica existir e o chamador pediu a aba do Forms ("Respostas..."),
    // lemos a primeira aba para suportar planilhas do Google Forms com aba renomeada.
    const wantsFormsFallback = names.some((name) => normalizeText(name).includes('respostas'));
    if (titles.length === 0 && wantsFormsFallback && existing[0] !== undefined) {
      titles = [existing[0]];
    }
    if (titles.length === 0) return [];

    const url = new URL(`${SHEETS}/${encodeURIComponent(this.options.sheetId)}/values:batchGet`);
    for (const title of titles)
      url.searchParams.append('ranges', `'${title.replaceAll("'", "''")}'`);
    url.searchParams.set('valueRenderOption', 'FORMATTED_VALUE');
    url.searchParams.set('majorDimension', 'ROWS');
    const body = await this.getJson(url);

    const ranges = field(body, 'valueRanges');
    if (!Array.isArray(ranges)) {
      throw new RepositoryError('Resposta inesperada do Google Sheets (sem valueRanges).');
    }
    return titles.map((title, index) => toTab(title, field(ranges[index], 'values')));
  }

  private async listTitles(): Promise<string[]> {
    const url = new URL(`${SHEETS}/${encodeURIComponent(this.options.sheetId)}`);
    url.searchParams.set('fields', 'sheets.properties.title');
    const sheets = field(await this.getJson(url), 'sheets');
    if (!Array.isArray(sheets)) {
      throw new RepositoryError('Resposta inesperada do Google Sheets (sem abas).');
    }
    return sheets.flatMap((sheet) => {
      const title = field(field(sheet, 'properties'), 'title');
      return typeof title === 'string' ? [title] : [];
    });
  }

  private defaultAccessToken(): () => Promise<string> {
    const jwt = new JWT({
      email: this.options.serviceAccountEmail,
      key: this.options.privateKey.replaceAll('\\n', '\n'),
      scopes: SCOPES,
    });
    return async () => {
      const { token } = await jwt.getAccessToken();
      if (!token) throw new Error('token vazio');
      return token;
    };
  }

  private async getJson(url: URL): Promise<unknown> {
    let token: string;
    try {
      token = await this.getAccessToken();
    } catch {
      // O motivo detalhado pode citar a chave; não o repassamos.
      throw new RepositoryError(
        'Não foi possível autenticar na conta de serviço do Google. Confira GOOGLE_SERVICE_ACCOUNT_EMAIL e GOOGLE_PRIVATE_KEY.',
      );
    }

    let lastProblem = 'falha de rede';
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) await sleep(this.retryDelayMs);
      let response: Response;
      try {
        response = await this.fetchImpl(url, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
          signal: AbortSignal.timeout(this.timeoutMs),
        });
      } catch {
        lastProblem = 'sem resposta (rede ou tempo esgotado)';
        continue;
      }

      if (response.ok) {
        try {
          return await response.json();
        } catch {
          throw new RepositoryError('O Google respondeu algo que não é JSON.');
        }
      }
      if (isRetryable(response.status) && attempt === 0) {
        lastProblem = `HTTP ${response.status}`;
        continue;
      }
      throw await this.httpError(response, token);
    }
    throw new RepositoryError(`Não foi possível ler a planilha: ${lastProblem}.`);
  }

  private async httpError(response: Response, token: string): Promise<RepositoryError> {
    const { status } = response;
    const { serviceAccountEmail } = this.options;
    if (status === 401 || status === 403) {
      return new RepositoryError(
        `O Google negou o acesso (HTTP ${status}). Compartilhe a planilha com ${serviceAccountEmail} como Leitor e confirme que as APIs Sheets e Drive estão ativadas.`,
      );
    }
    if (status === 404) {
      return new RepositoryError(
        'Planilha não encontrada (HTTP 404). Confira o NAPEN_SHEET_ID e se ela foi compartilhada com a conta de serviço.',
      );
    }
    const detail = (await readErrorMessage(response)).replaceAll(token, '[redigido]');
    return new RepositoryError(`O Google respondeu HTTP ${status}${detail ? `: ${detail}` : ''}.`);
  }
}

function field(source: unknown, key: string): unknown {
  return typeof source === 'object' && source !== null
    ? (source as Record<string, unknown>)[key]
    : undefined;
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const message = field(field(await response.json(), 'error'), 'message');
    return typeof message === 'string' ? message.slice(0, MAX_DETAIL_LENGTH) : '';
  } catch {
    return '';
  }
}

const toText = (value: unknown): string =>
  value === null || value === undefined ? '' : String(value);

function toTab(name: string, values: unknown): SheetTab {
  const grid: unknown[][] = Array.isArray(values)
    ? values.map((row) => (Array.isArray(row) ? row : []))
    : [];
  const [header = [], ...rows] = grid;
  return {
    name,
    header: header.map(toText),
    // A faixa começa em A1: a posição na lista é a linha da planilha (a 1ª linha de dados é a 2).
    rows: rows.map((cells, index) => ({ rowNumber: index + 2, cells: cells.map(toText) })),
  };
}
