import { describe, expect, it } from 'vitest';

import { escapeCsvField, toCsv } from './csv';

describe('escapeCsvField', () => {
  it('campos simples e vazios ficam como estão', () => {
    expect(escapeCsvField('abc')).toBe('abc');
    expect(escapeCsvField('')).toBe('');
    expect(escapeCsvField('São Paulo')).toBe('São Paulo');
  });

  it('X1: campo com `;` vai entre aspas', () => {
    expect(escapeCsvField('a;b')).toBe('"a;b"');
  });

  it('X1: aspas são duplicadas e o campo é cercado por aspas', () => {
    expect(escapeCsvField('disse "oi"')).toBe('"disse ""oi"""');
  });

  it('X1: quebra de linha (\\n e \\r\\n) vai entre aspas', () => {
    expect(escapeCsvField('linha1\nlinha2')).toBe('"linha1\nlinha2"');
    expect(escapeCsvField('a\r\nb')).toBe('"a\r\nb"');
  });

  it('X1: =cmd recebe o prefixo \' (injeção de fórmula); com ; e " continua sendo escapado', () => {
    expect(escapeCsvField('=1+1')).toBe("'=1+1");
    expect(escapeCsvField('=HYPERLINK("http://x";"y")')).toBe('"\'=HYPERLINK(""http://x"";""y"")"');
  });

  it("X1: +, -, @, tab e CR no início também recebem o prefixo '", () => {
    expect(escapeCsvField('+1')).toBe("'+1");
    expect(escapeCsvField('-1')).toBe("'-1");
    expect(escapeCsvField('@x')).toBe("'@x");
    expect(escapeCsvField('\tcmd')).toBe("'\tcmd");
    expect(escapeCsvField('\rcmd')).toBe('"\'\rcmd"');
  });

  it('só o PRIMEIRO caractere conta: = ou - no meio do texto não é alterado', () => {
    expect(escapeCsvField('a=b')).toBe('a=b');
    expect(escapeCsvField('Centro - Norte')).toBe('Centro - Norte');
  });
});

describe('toCsv', () => {
  const csv = toCsv(
    ['ID', 'Nome'],
    [
      ['1', 'Ana'],
      ['2', 'Bruno; Jr'],
    ],
  );

  it('X2: começa com BOM UTF-8', () => {
    expect(csv.startsWith('﻿')).toBe(true);
  });

  it('X2: separa por `;` e termina cada linha com \\r\\n', () => {
    expect(csv).toBe('﻿ID;Nome\r\n1;Ana\r\n2;"Bruno; Jr"\r\n');
    expect(csv.split('\r\n')).toHaveLength(4); // 3 linhas + o vazio após o último \r\n
  });

  it('os cabeçalhos também são escapados', () => {
    expect(toCsv(['A;B'], []).startsWith('﻿"A;B"\r\n')).toBe(true);
  });

  it('sem linhas: só o cabeçalho', () => {
    expect(toCsv(['X', 'Y'], [])).toBe('﻿X;Y\r\n');
  });
});
