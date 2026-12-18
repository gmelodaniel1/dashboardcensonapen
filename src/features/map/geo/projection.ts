import {
  geoMercator,
  geoPath,
  type GeoPath,
  type GeoPermissibleObjects,
  type GeoProjection,
} from 'd3-geo';
import type { FeatureCollection, Geometry } from 'geojson';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';

export interface MeshFeature<P> {
  type: 'Feature';
  properties: P;
  geometry: Geometry;
}

/** Features de um objeto do TopoJSON (`uf` ou `municipios`). */
export function meshFeatures<P>(topology: Topology, objectName: string): MeshFeature<P>[] {
  const object = topology.objects[objectName] as GeometryCollection | undefined;
  if (!object) throw new Error(`A malha não tem o objeto "${objectName}".`);
  return feature(topology, object).features as MeshFeature<P>[];
}

export interface MapGeometry {
  projection: GeoProjection;
  path: GeoPath<unknown, GeoPermissibleObjects>;
}

/** Projeção Mercator ajustada ao retângulo `[x0, y0, x1, y1]` (sem tiles; o SVG é desenhado pelo React). */
export function createGeometry(
  features: readonly MeshFeature<unknown>[],
  box: readonly [number, number, number, number],
): MapGeometry {
  const [x0, y0, x1, y1] = box;
  const collection: FeatureCollection = {
    type: 'FeatureCollection',
    features: [...features] as FeatureCollection['features'],
  };
  const projection = geoMercator().fitExtent(
    [
      [x0, y0],
      [x1, y1],
    ],
    collection,
  );
  return { projection, path: geoPath(projection) };
}
