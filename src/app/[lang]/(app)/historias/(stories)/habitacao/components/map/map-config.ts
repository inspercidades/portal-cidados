import { trainModelUrl, zonesUrl } from "../../constants";
import { createRoute } from "./rail-path";

export const ZONES_URL = zonesUrl;
export const TRAIN_MODEL_URL = trainModelUrl;

/** Temporary basemap. Stage 2 swaps this for the Mapbox Studio style. */
export const MAPBOX_STYLE = "mapbox://styles/mapbox/light-v11";

export const ZONES_SOURCE_ID = "zonas-od";
export const ZONES_LAYER_ID = "zonas-od-extrusao";
export const TRAIN_LAYER_ID = "trem-linha6";
export const BUILDINGS_LAYER_ID = "predios-centro";

export const SP_CENTER: [number, number] = [-46.633, -23.68];

export type Camera = {
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
};

export const BASE_CAMERA: Camera = {
  center: SP_CENTER,
  zoom: 9.6,
  pitch: 50,
  bearing: -15,
};

export const DATA_CAMERA: Camera = {
  center: [-46.66, -23.64],
  zoom: 10.35,
  pitch: 42,
  bearing: 22,
};

export const TRAB_CAMERA: Camera = {
  ...DATA_CAMERA,
  bearing: -18,
};

export const CENTRO_CAMERA: Camera = {
  center: [-46.648, -23.568],
  zoom: 11.4,
  pitch: 58,
  bearing: -18,
};

export const TOPO_CAMERA: Camera = {
  center: [-46.633, -23.66],
  zoom: 9.7,
  pitch: 5,
  bearing: 0,
};

export const LINHA6_CAMERA: Camera = {
  center: [-46.67, -23.508],
  zoom: 12.8,
  pitch: 48,
  bearing: -10,
};

export const ADENSA_CAMERA: Camera = {
  center: [-46.6423, -23.5425],
  zoom: 14,
  pitch: 58,
  bearing: -15,
};

export const ADENSA_GIRO_CAMERA: Camera = {
  ...ADENSA_CAMERA,
  bearing: 35,
};

export const ADENSA_COLUNAS_CAMERA: Camera = {
  center: [-46.64, -23.58],
  zoom: 10.9,
  pitch: 52,
  bearing: -20,
};

export const LINHA6_COLUNAS_CAMERA: Camera = {
  center: [-46.665, -23.56],
  zoom: 11.2,
  pitch: 52,
  bearing: -25,
};

export const LINHA6_CENTRO_CAMERA: Camera = {
  center: [-46.652, -23.551],
  zoom: 11.8,
  pitch: 48,
  bearing: -10,
};

export const LINHA6_ROUTE: [number, number][] = [
  [-46.6421, -23.5569],
  [-46.6518, -23.5487],
  [-46.6646, -23.5384],
  [-46.669, -23.533],
  [-46.6817, -23.5205],
  [-46.687, -23.5115],
  [-46.696, -23.499],
  [-46.7, -23.483],
  [-46.7065, -23.468],
];

/**
 * Single source of truth for "where is progress p": the train, the camera
 * that follows it and the moment each zone lights up all read from it.
 */
export const LINHA6 = createRoute(LINHA6_ROUTE);

export const TRAIN_ALTITUDE = 540;
export const TRAIN_LENGTH_M = 3600;
export const LINHA6_CORRIDOR_KM = 4.5;
/**
 * Lighting ramp, in route progress. A zone starts lighting when the nose
 * reaches it and is fully lit once the centre of the train passes it.
 */
export const TRAIN_LIT_RAMP = TRAIN_LENGTH_M / 2 / 1000 / LINHA6.lengthKm;

// ── Choreography. Tune these with the designer; nothing else needs to change.

/**
 * Total scroll distance for the train run, in vh, measured from the centre
 * of the "primeira aposta" card to the centre of the next card. The prototype
 * used 100vh, which made the train cross 12 km in a single screen of scroll.
 */
export const TRAIN_SCRUB_VH = 250;
/** Camera flight between views. */
export const CAMERA_DURATION_MS = 2600;
/** Crossfade between zone palettes. */
export const COLOR_FADE_MS = 700;
/** Zone height morph, picked by whether the columns rise or collapse. */
export const HEIGHT_TIMING = {
  grow: { delay: 350, duration: 2000 },
  shrink: { delay: 0, duration: 1300 },
  same: { delay: 0, duration: 2200 },
};
export const ZONES_OPACITY_FADE_MS = 800;
export const TRAIN_FADE_MS = 450;
export const BUILDINGS_APPEAR_MS = 1800;
export const BUILDINGS_HIDE_MS = 700;
/** Smoothing of the scroll-driven second growth stage of the buildings. */
export const BUILDINGS_SCROLL_TAU_MS = 130;

export const DECILE_COLORS = [
  "#a9d6e5",
  "#89c2d9",
  "#61a5c2",
  "#468faf",
  "#2c7da0",
  "#2a6f97",
  "#014f86",
  "#01497c",
  "#013a63",
  "#012a4a",
];

export const ZONE_SHADES = [
  "#d7dde6",
  "#e8ecf1",
  "#dfe4eb",
  "#eef1f5",
  "#d2d9e3",
];
export const ZONE_HEIGHTS = [340, 380, 420, 460, 500];

export const LINHA6_GRAY = "#e0e4e9";
export const LINHA6_CITY_BASE = "#cfe2ee";
export const LAMINA_OPACITY = 0.55;

export type MapView =
  | "flat"
  | "mora"
  | "trab"
  | "centro"
  | "topo"
  | "reset"
  | "linha6"
  | "linha6centro"
  | "linha6cidade"
  | "linha6colunas"
  | "adensa"
  | "adensagiro"
  | "adensacidade"
  | "adensacolunas";

export const HEIGHT_PROP: Record<MapView, string> = {
  flat: "h0",
  mora: "h_mora",
  trab: "h_trab",
  centro: "h_trab",
  topo: "h_trab",
  reset: "h0",
  linha6: "h_flat",
  linha6centro: "h_flat",
  linha6cidade: "h_flat",
  linha6colunas: "h_l6",
  adensa: "h_flat",
  adensagiro: "h_flat",
  adensacidade: "h_flat",
  adensacolunas: "h_ad",
};

export const HIDDEN_ZONE_VIEWS: MapView[] = ["reset"];

/**
 * The train only shows while the camera rides with it. In "linha6centro" it
 * would sit parked in Brasilândia, outside the frame.
 */
export const TRAIN_VIEWS: MapView[] = ["linha6"];

export const BUILDING_VIEWS: MapView[] = ["adensa", "adensagiro"];

/** Views whose zone colours follow the train. */
export const LINHA6_PROGRESS_VIEWS: MapView[] = ["linha6", "linha6centro"];

export const LAMINA_VIEWS: MapView[] = [
  "linha6",
  "linha6centro",
  "adensa",
  "adensagiro",
];

export function viewForCityStep(step: number): MapView {
  if (step <= 0) return "flat";
  if (step === 1) return "mora";
  if (step === 4) return "centro";
  if (step === 5) return "topo";
  return "trab";
}

export function viewForScenarioStep(step: number): MapView {
  if (step <= 0) return "reset";
  if (step === 1 || step === 2) return "linha6";
  if (step === 3) return "linha6centro";
  if (step === 4) return "linha6cidade";
  if (step === 5) return "linha6colunas";
  if (step === 6) return "adensa";
  if (step === 7) return "adensagiro";
  if (step === 8) return "adensacidade";
  return "adensacolunas";
}

export function legendForView(view: MapView): "mora" | "trab" | null {
  if (view === "flat" || view === "mora") return "mora";
  if (view === "trab" || view === "centro" || view === "topo") return "trab";
  return null;
}
