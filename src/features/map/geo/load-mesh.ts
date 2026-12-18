import type { Topology } from 'topojson-specification';

/** Carrega uma malha TopoJSON pelo caminho público (`/geo/...`). Injetável nos testes. */
export type MeshLoader = (path: string) => Promise<Topology>;

export const UF_MESH_PATH = '/geo/br-uf.topo.json';
export const municipalityMeshPath = (uf: string): string => `/geo/municipios/${uf}.topo.json`;

const cache = new Map<string, Promise<Topology>>();

/**
 * Baixa a malha, com cache no cliente (uma requisição por arquivo). Falhas NÃO ficam em cache:
 * "Tentar novamente" refaz o download.
 */
export const loadMesh: MeshLoader = (path) => {
  const cached = cache.get(path);
  if (cached) return cached;

  const request = fetch(path)
    .then((response) => {
      if (!response.ok) throw new Error(`Falha ao carregar ${path} (HTTP ${response.status})`);
      return response.json() as Promise<Topology>;
    })
    .catch((error: unknown) => {
      cache.delete(path);
      throw error;
    });
  cache.set(path, request);
  return request;
};

/** Só para testes. */
export function resetMeshCache(): void {
  cache.clear();
}
