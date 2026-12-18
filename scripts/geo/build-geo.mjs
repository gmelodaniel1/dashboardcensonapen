#!/usr/bin/env node
/**
 * Gera as malhas do mapa em `public/geo/` (resultado COMMITADO; ver scripts/geo/README.md).
 *
 *   Fonte:   API de malhas do IBGE (dados abertos, sem credencial)
 *            https://servicodados.ibge.gov.br/api/v3/malhas
 *   Uso:     npm run geo:build
 *   Saída:   public/geo/br-uf.topo.json              objeto `uf`         (propriedade `sigla`)
 *            public/geo/municipios/{UF}.topo.json    objeto `municipios` (propriedades `cod`, `nome`)
 *
 * Testes automatizados nunca acessam a rede: eles leem os arquivos gerados.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import mapshaper from 'mapshaper';

const API = 'https://servicodados.ibge.gov.br/api/v3/malhas';
const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

// Simplificação (Visvalingam, mantendo as formas) e quantização das coordenadas do TopoJSON.
const UF_SIMPLIFY = '100%'; // sem simplificar: a malha "minima" do IBGE já é leve
const MUNICIPALITY_SIMPLIFY = '45%';
const QUANTIZATION = 10000;
const LIMITS = { uf: 150 * 1024, municipality: 250 * 1024 };

// ── tabela de municípios do IBGE (T33): código → nome/UF ─────────────────────────
const municipios = JSON.parse(
  await readFile(root('src/server/reference/ibge-municipios.json'), 'utf8'),
);
const byCod = new Map(municipios.map((m) => [m.cod, m]));
const ufCodeToSigla = new Map();
for (const m of municipios) ufCodeToSigla.set(m.cod.slice(0, 2), m.uf);

async function fetchJson(url) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(90_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      if (attempt === 4) throw new Error(`Falha ao baixar ${url}: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
}

/** GeoJSON → TopoJSON simplificado, com o nome do objeto (camada) pedido. */
async function toTopojson(geojson, layerName, simplify) {
  const commands = [
    '-i in.json',
    ...(simplify === '100%' ? [] : [`-simplify ${simplify} keep-shapes`]),
    `-rename-layers ${layerName}`,
    `-o out.json format=topojson quantization=${QUANTIZATION}`,
  ].join(' ');
  const outputs = await mapshaper.applyCommands(commands, { 'in.json': JSON.stringify(geojson) });
  return JSON.parse(outputs['out.json'].toString());
}

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
async function write(path, topology, limit) {
  const text = JSON.stringify(topology);
  const size = Buffer.byteLength(text);
  if (size > limit) throw new Error(`${path}: ${kb(size)} excede o limite de ${kb(limit)}`);
  await writeFile(root(path), text, 'utf8');
  return size;
}

await mkdir(root('public/geo/municipios'), { recursive: true });

// ── UFs ────────────────────────────────────────────────────────────────────────
console.log('Baixando a malha das UFs…');
const ufMesh = await fetchJson(
  `${API}/paises/BR?formato=application/vnd.geo%2Bjson&qualidade=minima&intrarregiao=UF`,
);
const ufFeatures = ufMesh.features.map((feature) => {
  const sigla = ufCodeToSigla.get(String(feature.properties.codarea));
  if (!sigla) throw new Error(`UF desconhecida: ${feature.properties.codarea}`);
  return { type: 'Feature', properties: { sigla }, geometry: feature.geometry };
});
if (ufFeatures.length !== 27) throw new Error(`Esperava 27 UFs, veio ${ufFeatures.length}`);
const ufSize = await write(
  'public/geo/br-uf.topo.json',
  await toTopojson({ type: 'FeatureCollection', features: ufFeatures }, 'uf', UF_SIMPLIFY),
  LIMITS.uf,
);
console.log(`  br-uf.topo.json: ${kb(ufSize)} (27 UFs)`);

// ── municípios por UF ──────────────────────────────────────────────────────────
let total = 0;
for (const [ufCode, sigla] of [...ufCodeToSigla.entries()].sort()) {
  const mesh = await fetchJson(
    `${API}/estados/${ufCode}?formato=application/vnd.geo%2Bjson&qualidade=minima&intrarregiao=municipio`,
  );
  const features = mesh.features.map((feature) => {
    const cod = String(feature.properties.codarea);
    const info = byCod.get(cod);
    if (!info) throw new Error(`Município ${cod} não existe em ibge-municipios.json`);
    return { type: 'Feature', properties: { cod, nome: info.nome }, geometry: feature.geometry };
  });
  total += features.length;
  const size = await write(
    `public/geo/municipios/${sigla}.topo.json`,
    await toTopojson({ type: 'FeatureCollection', features }, 'municipios', MUNICIPALITY_SIMPLIFY),
    LIMITS.municipality,
  );
  console.log(`  municipios/${sigla}.topo.json: ${kb(size)} (${features.length} municípios)`);
}

const inMesh = new Set();
for (const sigla of new Set(ufCodeToSigla.values())) {
  const topology = JSON.parse(
    await readFile(root(`public/geo/municipios/${sigla}.topo.json`), 'utf8'),
  );
  for (const g of topology.objects.municipios.geometries) inMesh.add(g.properties.cod);
}
const missing = municipios.filter((m) => !inMesh.has(m.cod));
console.log(`OK: ${total} municípios em 27 arquivos (tabela IBGE: ${municipios.length}).`);
if (missing.length > 0) {
  console.log(
    `Sem desenho na malha: ${missing.map((m) => `${m.nome}/${m.uf} (${m.cod})`).join(', ')}`,
  );
}
