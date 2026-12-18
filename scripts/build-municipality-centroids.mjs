#!/usr/bin/env node
/**
 * Gera `src/server/reference/ibge-centroids.json` a partir dos arquivos TopoJSON
 * municipais já versionados em `public/geo/municipios/*.topo.json`.
 *
 * Uso: npm run ibge:centroids
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { geoCentroid } from 'd3-geo';
import { feature } from 'topojson-client';

const GEO_DIR = fileURLToPath(new URL('../public/geo/municipios', import.meta.url));
const OUTPUT = fileURLToPath(
  new URL('../src/server/reference/ibge-centroids.json', import.meta.url),
);

const round4 = (n) => Math.round(n * 10_000) / 10_000;

const files = (await readdir(GEO_DIR)).filter((name) => name.endsWith('.topo.json')).sort();
const entries = [];

for (const file of files) {
  const topology = JSON.parse(await readFile(path.join(GEO_DIR, file), 'utf8'));
  const collection = feature(topology, topology.objects.municipios);
  for (const geom of collection.features) {
    const cod = String(geom.properties?.cod ?? '');
    if (!/^\d{7}$/.test(cod)) {
      throw new Error(`Código IBGE inválido em ${file}: "${cod}"`);
    }
    const [rawLng, rawLat] = geoCentroid(geom);
    const lat = round4(rawLat);
    const lng = round4(rawLng);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -34 ||
      lat > 6 ||
      lng < -74 ||
      lng > -28
    ) {
      throw new Error(`Centroide fora do Brasil para ${cod} (${file}): [${lat}, ${lng}]`);
    }
    entries.push([cod, [lat, lng]]);
  }
}

entries.sort((a, b) => a[0].localeCompare(b[0]));
const centroids = Object.fromEntries(entries);
await writeFile(OUTPUT, `${JSON.stringify(centroids)}\n`, 'utf8');
console.log(`OK: ${entries.length} centroides IBGE → ${OUTPUT}`);
