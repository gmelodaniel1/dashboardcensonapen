import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { describe, expect, it } from 'vitest';

import { UF } from '@/domain/schemas/enums';
import { UF_TABLE } from '@/domain/taxonomy/uf';
import municipios from '@/server/reference/ibge-municipios.json';

const GEO = join(process.cwd(), 'public/geo');
const UF_LIMIT = 150 * 1024;
const MUNICIPALITY_LIMIT = 250 * 1024;

const readTopology = (path: string): Topology => JSON.parse(readFileSync(path, 'utf8')) as Topology;
const features = (topology: Topology, object: string) =>
  feature(topology, topology.objects[object] as GeometryCollection).features;

describe('public/geo/br-uf.topo.json', () => {
  const path = join(GEO, 'br-uf.topo.json');
  const topology = readTopology(path);
  const ufs = features(topology, 'uf');

  it('pesa até 150 KB', () => {
    expect(statSync(path).size).toBeLessThanOrEqual(UF_LIMIT);
  });

  it('tem 27 features, uma por UF, com siglas válidas e sem repetição', () => {
    expect(ufs).toHaveLength(27);
    const siglas = ufs.map((f) => (f.properties as { sigla: string }).sigla);
    expect(new Set(siglas).size).toBe(27);
    for (const sigla of siglas) expect(UF.safeParse(sigla).success, sigla).toBe(true);
  });

  it('as geometrias são polígonos', () => {
    for (const f of ufs) expect(['Polygon', 'MultiPolygon']).toContain(f.geometry.type);
  });
});

describe('public/geo/municipios/{UF}.topo.json', () => {
  const dir = join(GEO, 'municipios');
  const files = readdirSync(dir).filter((f) => f.endsWith('.topo.json'));
  const byCod = new Map(municipios.map((m) => [m.cod, m]));

  it('há um arquivo por UF', () => {
    expect(files.map((f) => f.replace('.topo.json', '')).sort()).toEqual([...UF.options].sort());
  });

  it('cada arquivo pesa até 250 KB', () => {
    for (const file of files) {
      expect(statSync(join(dir, file)).size, file).toBeLessThanOrEqual(MUNICIPALITY_LIMIT);
    }
  });

  it('todo município tem `cod` e `nome`, existe em ibge-municipios.json (T33) e é da mesma UF', () => {
    for (const file of files) {
      const sigla = file.replace('.topo.json', '');
      for (const f of features(readTopology(join(dir, file)), 'municipios')) {
        const { cod, nome } = f.properties as { cod: string; nome: string };
        const info = byCod.get(cod);
        expect(info, `${sigla} ${cod}`).toBeDefined();
        expect(info?.uf).toBe(sigla);
        expect(nome).toBe(info?.nome);
      }
    }
  });

  it('o `cod` de cada município começa com o ibgeCode da UF do arquivo', () => {
    for (const file of files) {
      const sigla = file.replace('.topo.json', '');
      const ibgeCode = UF_TABLE.find((u) => u.code === sigla)?.ibgeCode;
      for (const f of features(readTopology(join(dir, file)), 'municipios')) {
        expect((f.properties as { cod: string }).cod.startsWith(String(ibgeCode)), `${sigla}`).toBe(
          true,
        );
      }
    }
  });

  it('a soma é 5.570 (a tabela do IBGE tem +1: Boa Esperança do Norte/MT, ainda sem malha; ver README)', () => {
    let total = 0;
    const seen = new Set<string>();
    for (const file of files) {
      for (const f of features(readTopology(join(dir, file)), 'municipios')) {
        total += 1;
        seen.add((f.properties as { cod: string }).cod);
      }
    }
    expect(total).toBe(5570);
    expect(seen.size).toBe(5570);
    const missing = municipios.filter((m) => !seen.has(m.cod)).map((m) => m.cod);
    expect(missing).toEqual(['5101837']);
  });
});

describe('test/fixtures/geo (malha mínima para os testes de UI)', () => {
  it('br-uf.topo.json é um TopoJSON válido com 3 UFs', () => {
    const topology = readTopology(join(process.cwd(), 'test/fixtures/geo/br-uf.topo.json'));
    const ufs = features(topology, 'uf');
    expect(ufs.map((f) => (f.properties as { sigla: string }).sigla)).toEqual(['PE', 'RN', 'SP']);
  });

  it('municipios/PE.topo.json é válido, com códigos existentes na tabela do IBGE', () => {
    const topology = readTopology(join(process.cwd(), 'test/fixtures/geo/municipios/PE.topo.json'));
    const list = features(topology, 'municipios');
    expect(list).toHaveLength(3);
    const byCod = new Map(municipios.map((m) => [m.cod, m]));
    for (const f of list) {
      const { cod, nome } = f.properties as { cod: string; nome: string };
      expect(byCod.get(cod)?.nome).toBe(nome);
    }
  });
});
