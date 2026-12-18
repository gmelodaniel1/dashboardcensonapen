import 'server-only';

import type { UF } from '@/domain/schemas/enums';
import { normalizeText } from '@/domain/text';

import rawCentroids from './ibge-centroids.json';
import rawMunicipios from './ibge-municipios.json';

export interface Municipio {
  /** Código IBGE, 7 dígitos. */
  readonly cod: string;
  readonly nome: string;
  readonly uf: UF;
}

export interface Coordinates {
  readonly lat: number;
  readonly lng: number;
}

/** Resolve (nome, UF) → código IBGE. `undefined` se não houver correspondência. */
export type MunicipalityResolver = (name: string, uf: UF) => string | undefined;

/** Resolve código IBGE (7 dígitos) → centroide geográfico. */
export type MunicipalityCoordsResolver = (ibgeCode: string) => Coordinates | undefined;

// O JSON é gerado por `scripts/build-ibge-municipios.mjs`; o teste garante UF válida e prefixo coerente.
const MUNICIPIOS = rawMunicipios as readonly Municipio[];
const CENTROIDS = rawCentroids as Readonly<Record<string, readonly number[]>>;

const BY_COD: ReadonlyMap<string, Municipio> = new Map(MUNICIPIOS.map((m) => [m.cod, m]));

/** Chave = UF + nome normalizado (sem acento, caixa, hífen ou apóstrofo). */
const BY_NAME: ReadonlyMap<string, Municipio> = (() => {
  const map = new Map<string, Municipio>();
  for (const m of MUNICIPIOS) {
    const key = `${m.uf}|${normalizeText(m.nome)}`;
    if (!map.has(key)) map.set(key, m);
  }
  return map;
})();

export function getMunicipio(cod: string): Municipio | undefined {
  return BY_COD.get(cod);
}

export const resolveMunicipio: MunicipalityResolver = (name, uf) => {
  const normalized = normalizeText(name);
  if (normalized === '') return undefined;
  return BY_NAME.get(`${uf}|${normalized}`)?.cod;
};

export const resolveMunicipioCoords: MunicipalityCoordsResolver = (cod) => {
  const pair = CENTROIDS[cod];
  const lat = pair?.[0];
  const lng = pair?.[1];
  return lat !== undefined && lng !== undefined ? { lat, lng } : undefined;
};
