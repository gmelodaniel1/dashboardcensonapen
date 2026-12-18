import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

// Não há runtime de Apps Script nos testes: a revisão do comportamento é manual (T40).
// Aqui só garantimos que nada sensível está escrito no arquivo.

const source = readFileSync(resolve('scripts/apps-script/onChange.gs'), 'utf8');

describe('scripts/apps-script/onChange.gs', () => {
  it('não contém nenhuma URL literal', () => {
    expect(source).not.toMatch(/https?:\/\//i);
    expect(source).not.toMatch(/\.vercel\.app|\.example\.|localhost/i);
  });

  it('não contém segredo literal: lê URL e segredo das Propriedades do script', () => {
    expect(source).toContain('PropertiesService.getScriptProperties()');
    expect(source).toContain("getProperty('NAPEN_WEBHOOK_URL')");
    expect(source).toContain("getProperty('NAPEN_WEBHOOK_SECRET')");
    // nenhuma sequência longa de letras/números que lembre uma chave ou token
    expect(source).not.toMatch(/['"][A-Za-z0-9_\-]{32,}['"]/);
  });

  it('envia o segredo no header combinado com o servidor e expõe instalarGatilho()', () => {
    expect(source).toContain("'x-napen-webhook-secret'");
    expect(source).toMatch(/function onChange\(/);
    expect(source).toMatch(/function instalarGatilho\(/);
    expect(source).toContain('.onChange()');
  });

  it('não registra a URL nem o segredo nos logs', () => {
    const logCalls = source.match(/console\.(error|log|warn)\([^;]*\);/g) ?? [];
    expect(logCalls.length).toBeGreaterThan(0);
    for (const call of logCalls) {
      expect(call).not.toMatch(/\burl\b|\bsecret\b/);
    }
  });
});
