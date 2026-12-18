import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import type { SourceFile } from './find-violations';

const SOURCE_EXTENSION = /\.(ts|tsx)$/;

/** Lê recursivamente os arquivos `.ts`/`.tsx` de `dir` (relativo à raiz do projeto). */
export function readSourceFiles(dir: string, root: string = process.cwd()): SourceFile[] {
  const files: SourceFile[] = [];

  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (SOURCE_EXTENSION.test(entry.name)) {
        files.push({
          path: relative(root, full).replace(/\\/g, '/'),
          source: readFileSync(full, 'utf8'),
        });
      }
    }
  };

  walk(join(root, dir));
  return files;
}
