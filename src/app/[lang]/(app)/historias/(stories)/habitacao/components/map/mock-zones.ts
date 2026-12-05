import {
  LINHA6,
  LINHA6_CORRIDOR_KM,
  LINHA6_ROUTE,
  ZONE_HEIGHTS,
  ZONE_SHADES,
  ZONES_URL,
} from "./map-config";

/**
 * Provisional attributes painted on the real OD zone geometries.
 * Moradia uses 1/area; emprego uses 1/(area × distance² to Sé).
 * Stage 2 replaces both with the 2023 Origin-Destination survey.
 *
 * `l6_s` (when a zone lights up as the train passes) is not survey data: it
 * comes from projecting the zone onto the route, so keep it when swapping in
 * the real attributes.
 */

type LngLat = [number, number];
type Ring = number[][];
type PolygonCoords = Ring[];
type MultiPolygonCoords = PolygonCoords[];

export type ZoneProps = {
  id?: number;
  nome?: string;
  area_ha: number;
  c0: string;
  h0: number;
  h_flat: number;
  d_mora: number;
  h_mora: number;
  d_trab: number;
  h_trab: number;
  l6_s: number;
  l6_c: string;
  h_l6: number;
  adensa_c: string;
  h_ad: number;
  /**
   * Tallest height the zone reaches in any view. The paint expression falls
   * back to it, which is what Mapbox's worker sees when it sizes the tile for
   * culling (feature-state is unknown there).
   */
  h_max: number;
};

/** Every height a zone can take, one per view family. */
export const HEIGHT_KEYS = [
  "h0",
  "h_flat",
  "h_mora",
  "h_trab",
  "h_l6",
  "h_ad",
] as const satisfies readonly (keyof ZoneProps)[];

type ZoneGeometry =
  | { type: "Polygon"; coordinates: PolygonCoords }
  | { type: "MultiPolygon"; coordinates: MultiPolygonCoords };

export type ZoneFeature = {
  type: "Feature";
  /** Dense index, used as the feature-state id. */
  id: number;
  geometry: ZoneGeometry;
  properties: ZoneProps;
};

export type ZoneCollection = {
  type: "FeatureCollection";
  features: ZoneFeature[];
};

const SE: LngLat = [-46.634, -23.55];

function outerRing(feature: ZoneFeature): Ring {
  return feature.geometry.type === "Polygon"
    ? feature.geometry.coordinates[0]
    : feature.geometry.coordinates[0][0];
}

/** Area-weighted centroid of the outer ring; vertex mean if the ring is degenerate. */
function centroidOf(feature: ZoneFeature): LngLat {
  const ring = outerRing(feature);
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const cross = xj * yi - xi * yj;
    area += cross;
    cx += (xj + xi) * cross;
    cy += (yj + yi) * cross;
  }
  if (Math.abs(area) > 1e-12) return [cx / (3 * area), cy / (3 * area)];
  let sx = 0;
  let sy = 0;
  for (const [x, y] of ring) {
    sx += x;
    sy += y;
  }
  const n = ring.length || 1;
  return [sx / n, sy / n];
}

function kmBetween(a: LngLat, b: LngLat) {
  const dx = (a[0] - b[0]) * 111 * Math.cos((-23.55 * Math.PI) / 180);
  const dy = (a[1] - b[1]) * 111;
  return Math.hypot(dx, dy);
}

function decileOf(sorted: number[], value: number) {
  const index = sorted.findIndex((item) => item >= value);
  const rank = index < 0 ? sorted.length - 1 : index;
  return Math.min(9, Math.floor((rank / sorted.length) * 10));
}

export function enrichZones(raw: {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: ZoneGeometry;
    properties: { area_ha?: number; nome?: string; id?: number };
  }>;
}): ZoneCollection {
  const features: ZoneFeature[] = raw.features.map((feature, index) => ({
    type: "Feature",
    id: index,
    geometry: feature.geometry,
    properties: {
      id: feature.properties.id,
      nome: feature.properties.nome,
      area_ha: feature.properties.area_ha ?? 1,
      c0: ZONE_SHADES[(index * 7) % ZONE_SHADES.length],
      h0: ZONE_HEIGHTS[(index * 13) % ZONE_HEIGHTS.length],
      h_flat: 30,
      d_mora: 0,
      h_mora: 0,
      d_trab: 0,
      h_trab: 0,
      l6_s: 2,
      l6_c: "#89c2d9",
      h_l6: 600,
      adensa_c: "#cfe2ee",
      h_ad: 700,
      h_max: 0,
    },
  }));

  const moraScores = features.map(
    (feature) => 1 / Math.max(feature.properties.area_ha, 0.01),
  );
  const trabScores = features.map((feature, index) => {
    const distance = 1 + kmBetween(centroidOf(feature), SE);
    return moraScores[index] / (distance * distance);
  });
  const sortedMora = [...moraScores].sort((a, b) => a - b);
  const sortedTrab = [...trabScores].sort((a, b) => a - b);

  features.forEach((feature, index) => {
    const mora = decileOf(sortedMora, moraScores[index]);
    const trab = decileOf(sortedTrab, trabScores[index]);
    const props = feature.properties;
    props.d_mora = mora;
    props.h_mora = 200 + mora * mora * 55;
    props.d_trab = trab;
    props.h_trab = 200 + trab * trab * 55;

    const center = centroidOf(feature);
    let nearest = Infinity;
    for (const stop of LINHA6_ROUTE) {
      nearest = Math.min(nearest, kmBetween(center, stop));
    }
    // Light up when the train passes the zone's own spot on the line. The
    // prototype used the index of the nearest stop, which drifted up to 6%
    // from the train because stops are not evenly spaced.
    props.l6_s =
      nearest <= LINHA6_CORRIDOR_KM ? LINHA6.project(center).along : 2;
    props.l6_c =
      nearest <= 1.5 ? "#01497c" : nearest <= 3 ? "#2c7da0" : "#89c2d9";
    props.h_l6 =
      nearest <= 1.5
        ? 3600
        : nearest <= 3
          ? 2200
          : nearest <= LINHA6_CORRIDOR_KM
            ? 1200
            : 600;

    const fromSe = kmBetween(center, SE);
    props.adensa_c =
      fromSe <= 3
        ? "#01497c"
        : fromSe <= 7
          ? "#2c7da0"
          : fromSe <= 12
            ? "#61a5c2"
            : fromSe <= 18
              ? "#a9d6e5"
              : "#cfe2ee";
    props.h_ad =
      fromSe <= 2 ? 3400 : fromSe <= 5 ? 1400 : fromSe <= 12 ? 900 : 700;
    props.h_max = Math.max(...HEIGHT_KEYS.map((key) => props[key]));
  });

  return { type: "FeatureCollection", features };
}

let pending: Promise<ZoneCollection> | null = null;

export function loadMockZones() {
  if (!pending) {
    pending = fetch(ZONES_URL)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to load OD zones (${response.status})`);
        }
        return response.json();
      })
      .then((data) => enrichZones(data));
  }
  return pending.then((zones) => structuredClone(zones));
}
