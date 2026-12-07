import studyZones from "../../data/estudo/zonas.json";
import {
  DECILE_COLORS,
  FLAT_HEIGHT_M,
  LAMINA_HEIGHT_M,
  LINHA6,
  LINHA6_CORRIDOR_KM,
  NO_DATA_COLOR,
  NO_DATA_HEIGHT_M,
  WELFARE_COLORS,
  welfareHeight,
  ZONES_URL,
} from "./map-config";

/**
 * Zone attributes for the map, from Vitor Carboni's study (see
 * data/estudo/README.md). Geometry comes from the portal geojson and is
 * joined by OD zone id; both files come from the same export, in
 * inspercidades/portalcidados-data (geoportal/staging/historia_5_estudo_json.R).
 *
 * The 18 zones left out of the study sample keep their outline but get the
 * "no data" colour and a flat height, so the 325 zones the text talks about
 * are the ones with values on the map.
 *
 * `l6_s` (when a zone lights up as the train passes) is choreography, not
 * study data: it is the zone's position along the line.
 */

type LngLat = [number, number];
type Ring = number[][];
type PolygonCoords = Ring[];
type MultiPolygonCoords = PolygonCoords[];

type StudyZone = {
  id: number;
  nome: string;
  amostra: boolean;
  moradoresHa?: number;
  empregosHa?: number;
  decilMoradia?: number;
  decilEmprego?: number;
  bemEstarTransporte?: number;
  classeTransporte?: number;
  bemEstarAdensamento?: number;
  classeAdensamento?: number;
  adensada?: boolean;
  vantagem?: "transporte" | "adensamento" | "empate";
};

export type ZoneProps = {
  id: number;
  nome: string;
  inSample: boolean;
  /** One of the eight zones of the densification scenario. */
  densified: boolean;
  h0: number;
  h_flat: number;
  h_mora: number;
  h_trab: number;
  h_l6: number;
  h_ad: number;
  /**
   * Tallest height the zone reaches in any view. The paint expression falls
   * back to it, which is what Mapbox's worker sees when it sizes the tile for
   * culling (feature-state is unknown there).
   */
  h_max: number;
  c_mora: string;
  c_trab: string;
  /** Welfare gain class colour, transport scenario. */
  c_l6: string;
  /** Welfare gain class colour, densification scenario. */
  c_ad: string;
  /** Position along Line 6 (0..1) or 2 if outside the corridor. */
  l6_s: number;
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

type RawCollection = {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: ZoneGeometry;
    properties: { id: number; nome?: string };
  }>;
};

const BY_ID = new Map(
  (studyZones.zonas as StudyZone[]).map((zone) => [zone.id, zone]),
);

export function outerRing(feature: { geometry: ZoneGeometry }): Ring {
  return feature.geometry.type === "Polygon"
    ? feature.geometry.coordinates[0]
    : feature.geometry.coordinates[0][0];
}

/** Area-weighted centroid of the outer ring; vertex mean if degenerate. */
function centroidOf(ring: Ring): LngLat {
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

const decileHeight = (decile: number) => 200 + decile * decile * 55;

export function enrichZones(raw: RawCollection): ZoneCollection {
  const features = raw.features.map((feature, index): ZoneFeature => {
    const id = Number(feature.properties.id);
    const study = BY_ID.get(id);
    if (!study) throw new Error(`OD zone ${id} missing from the study data`);
    const inSample = study.amostra;
    const ring = outerRing(feature);
    const onLine = LINHA6.project(centroidOf(ring));

    const props: ZoneProps = {
      id,
      nome: study.nome,
      inSample,
      densified: Boolean(study.adensada),
      h0: inSample ? FLAT_HEIGHT_M : NO_DATA_HEIGHT_M,
      h_flat: LAMINA_HEIGHT_M,
      h_mora: inSample
        ? decileHeight(study.decilMoradia ?? 0)
        : NO_DATA_HEIGHT_M,
      h_trab: inSample
        ? decileHeight(study.decilEmprego ?? 0)
        : NO_DATA_HEIGHT_M,
      h_l6: inSample
        ? welfareHeight(study.bemEstarTransporte ?? 0)
        : NO_DATA_HEIGHT_M,
      h_ad: inSample
        ? welfareHeight(study.bemEstarAdensamento ?? 0)
        : NO_DATA_HEIGHT_M,
      h_max: 0,
      c_mora: inSample ? DECILE_COLORS[study.decilMoradia ?? 0] : NO_DATA_COLOR,
      c_trab: inSample ? DECILE_COLORS[study.decilEmprego ?? 0] : NO_DATA_COLOR,
      c_l6: inSample
        ? WELFARE_COLORS[study.classeTransporte ?? 0]
        : NO_DATA_COLOR,
      c_ad: inSample
        ? WELFARE_COLORS[study.classeAdensamento ?? 0]
        : NO_DATA_COLOR,
      l6_s:
        inSample && onLine.distanceKm <= LINHA6_CORRIDOR_KM ? onLine.along : 2,
    };
    props.h_max = Math.max(...HEIGHT_KEYS.map((key) => props[key]));
    return {
      type: "Feature",
      id: index,
      geometry: feature.geometry,
      properties: props,
    };
  });

  return { type: "FeatureCollection", features };
}

let pending: Promise<ZoneCollection> | null = null;

export function loadZones() {
  if (!pending) {
    pending = fetch(ZONES_URL)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to load OD zones (${response.status})`);
        }
        return response.json() as Promise<RawCollection>;
      })
      .then((data) => enrichZones(data));
  }
  return pending.then((zones) => structuredClone(zones));
}
