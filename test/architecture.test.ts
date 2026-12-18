import { describe, expect, it } from 'vitest';

import { findViolations } from './architecture/find-violations';
import { readSourceFiles } from './architecture/read-source-files';

// Segunda rede de segurança, independente do ESLint (SPEC §3.2).
describe('arquitetura: fronteiras entre camadas', () => {
  it('nenhum arquivo de src/ importa algo proibido pela SPEC §3.2', () => {
    const violations = findViolations(readSourceFiles('src'));
    const report = violations.map(
      (v) => `${v.file}:${v.line} importa "${v.specifier}" — ${v.message}`,
    );
    expect(report).toEqual([]);
  });
});
