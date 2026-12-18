#!/usr/bin/env node
/**
 * Gera `src/server/reference/ibge-municipios.json` a partir da API pública de localidades do IBGE.
 *
 *   Fonte: https://servicodados.ibge.gov.br/api/v1/localidades/municipios  (dados abertos, sem credencial)
 *   Uso:   npm run ibge:build
 *
 * O resultado é COMMITADO. Testes automatizados nunca acessam a rede (IMPLEMENTATION_PLAN, regra 4).
 * Se a API falhar, baixe o JSON manualmente e salve em um arquivo local; passe o caminho como argumento:
 *   node scripts/build-ibge-municipios.mjs caminho/para/municipios.json
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const SOURCE_URL = 'https://servicodados.ibge.gov.br/api/v1/localidades/municipios';
const OUTPUT = fileURLToPath(
  new URL('../src/server/reference/ibge-municipios.json', import.meta.url),
);
const MIN_EXPECTED = 5560; // o Brasil tem ~5.570 municípios

/** A UF vem de `microrregiao`; municípios recentes só têm `regiao-imediata`. */
function ufOf(m) {
  return (
    m.microrregiao?.mesorregiao?.UF?.sigla ??
    m['regiao-imediata']?.['regiao-intermediaria']?.UF?.sigla
  );
}

async function loadSource() {
  const localFile = process.argv[2];
  if (localFile) {
    console.log(`Lendo arquivo local: ${localFile}`);
    return JSON.parse(await readFile(localFile, 'utf8'));
  }
  console.log(`Baixando ${SOURCE_URL}`);
  const response = await fetch(SOURCE_URL, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`IBGE respondeu HTTP ${response.status}`);
  return response.json();
}

const source = await loadSource();
if (!Array.isArray(source)) throw new Error('Resposta inesperada: não é uma lista');

const municipios = source
  .map((m) => ({ cod: String(m.id), nome: String(m.nome), uf: ufOf(m) }))
  .sort((a, b) => a.cod.localeCompare(b.cod));

const invalid = municipios.filter((m) => !/^\d{7}$/.test(m.cod) || !m.nome || !m.uf);
if (invalid.length > 0) {
  throw new Error(`${invalid.length} município(s) inválido(s), ex.: ${JSON.stringify(invalid[0])}`);
}
if (municipios.length < MIN_EXPECTED) {
  throw new Error(`Só ${municipios.length} municípios (esperado ≥ ${MIN_EXPECTED}); abortando.`);
}

// Um registro por linha: diffs legíveis no git.
const body = municipios.map((m) => `  ${JSON.stringify(m)}`).join(',\n');
await writeFile(OUTPUT, `[\n${body}\n]\n`, 'utf8');
console.log(`OK: ${municipios.length} municípios → ${OUTPUT}`);
