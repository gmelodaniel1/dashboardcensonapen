import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createRepository,
  getRepository,
  readSheetsConfig,
  resolveDataSource,
  resetContainerForTests,
} from './container';
import { MockNapenRepository } from './repositories/mock/MockNapenRepository';
import { SpreadsheetNapenRepository } from './repositories/spreadsheet/SpreadsheetNapenRepository';

const SHEETS_ENV = {
  NAPEN_DATA_SOURCE: 'sheets',
  NAPEN_SHEET_ID: 'id-da-planilha',
  GOOGLE_SERVICE_ACCOUNT_EMAIL: 'leitor@projeto.iam.gserviceaccount.com',
  GOOGLE_PRIVATE_KEY: 'chave',
  NAPEN_WEBHOOK_SECRET: 'x'.repeat(32),
};

afterEach(() => {
  vi.unstubAllEnvs();
  resetContainerForTests();
});

describe('resolveDataSource', () => {
  it('sem a variável, o padrão é "mock"', () => {
    expect(resolveDataSource({})).toBe('mock');
    expect(resolveDataSource({ NAPEN_DATA_SOURCE: '' })).toBe('mock');
  });

  it('aceita "mock" e "sheets"', () => {
    expect(resolveDataSource({ NAPEN_DATA_SOURCE: 'mock' })).toBe('mock');
    expect(resolveDataSource({ NAPEN_DATA_SOURCE: 'sheets' })).toBe('sheets');
  });

  it('valor desconhecido lança erro na inicialização, citando o valor e as opções', () => {
    expect(() => resolveDataSource({ NAPEN_DATA_SOURCE: 'xyz' })).toThrow(/xyz/);
    expect(() => resolveDataSource({ NAPEN_DATA_SOURCE: 'xyz' })).toThrow(/mock/);
  });
});

describe('createRepository', () => {
  it('sem a variável usa o Mock', () => {
    expect(createRepository({})).toBeInstanceOf(MockNapenRepository);
  });

  it('NAPEN_DATA_SOURCE="xyz" lança erro', () => {
    expect(() => createRepository({ NAPEN_DATA_SOURCE: 'xyz' })).toThrow();
  });

  it('G15 · "sheets" sem variáveis do Google: erro listando TODAS as que faltam', () => {
    const run = () => createRepository({ NAPEN_DATA_SOURCE: 'sheets' });
    expect(run).toThrow(/NAPEN_SHEET_ID/);
    expect(run).toThrow(/GOOGLE_SERVICE_ACCOUNT_EMAIL/);
    expect(run).toThrow(/GOOGLE_PRIVATE_KEY/);
    expect(run).toThrow(/NAPEN_WEBHOOK_SECRET/);
  });

  it('"sheets" lista só as que faltam e não imprime os valores das presentes', () => {
    const env = {
      NAPEN_DATA_SOURCE: 'sheets',
      NAPEN_SHEET_ID: 'id-da-planilha',
      GOOGLE_SERVICE_ACCOUNT_EMAIL: 'x@y.iam.gserviceaccount.com',
      GOOGLE_PRIVATE_KEY: 'CHAVE-SECRETA',
    };
    const error = (() => {
      try {
        createRepository(env);
      } catch (e) {
        return e as Error;
      }
      return undefined;
    })();
    expect(error?.message).toContain('NAPEN_WEBHOOK_SECRET');
    expect(error?.message).not.toContain('NAPEN_SHEET_ID');
    expect(error?.message).not.toContain('CHAVE-SECRETA');
  });

  it('segredo do webhook com menos de 32 caracteres é recusado', () => {
    expect(() => readSheetsConfig({ ...SHEETS_ENV, NAPEN_WEBHOOK_SECRET: 'curto' })).toThrow(
      /32 caracteres/,
    );
  });

  it('com todas as variáveis, "sheets" cria o repositório sem tocar a rede', () => {
    expect(createRepository(SHEETS_ENV)).toBeInstanceOf(SpreadsheetNapenRepository);
  });

  it('readSheetsConfig apara os valores', () => {
    expect(readSheetsConfig({ ...SHEETS_ENV, NAPEN_SHEET_ID: '  abc  ' }).sheetId).toBe('abc');
  });
});

describe('getRepository', () => {
  it('é um singleton por processo', () => {
    expect(getRepository()).toBe(getRepository());
  });

  it('lê NAPEN_DATA_SOURCE do ambiente e falha cedo com valor inválido', () => {
    vi.stubEnv('NAPEN_DATA_SOURCE', 'xyz');
    expect(() => getRepository()).toThrow(/xyz/);
  });
});
