import type { ExpressionSpecification, Map as MapboxMap } from "mapbox-gl";

import { ADENSA_ZONE_NAMES, createBuildingsLayer, type BuildingsLayer } from "./buildings-layer";
import {
  ADENSA_CAMERA,
  ADENSA_COLUNAS_CAMERA,
  ADENSA_GIRO_CAMERA,
  BASE_CAMERA,
  CENTRO_CAMERA,
  DATA_CAMERA,
  DECILE_COLORS,
  easeInOutCubic,
  HEIGHT_PROP,
  HIDDEN_ZONE_VIEWS,
  LAMINA_OPACITY,
  LAMINA_VIEWS,
  LINHA6_CAMERA,
  LINHA6_CENTRO_CAMERA,
  LINHA6_CITY_BASE,
  LINHA6_COLUNAS_CAMERA,
  LINHA6_GRAY,
  linha6PointAt,
  NEUTRAL_VIEWS,
  TOPO_CAMERA,
  TRAB_CAMERA,
  ZONES_LAYER_ID,
  ZONES_SOURCE_ID,
  type Camera,
  type MapView,
} from "./map-config";
import { loadMockZones, type ZoneFeature } from "./mock-zones";
import { createTrainLayer, type TrainLayer } from "./train-layer";

type Expr = ExpressionSpecification;

const FLAT_COLOR: Expr = ["get", "c0"];
const ADENSA_COLOR: Expr = ["get", "adensa_c"];
const LINHA6_CITY_COLOR: Expr = [
  "case",
  ["<=", ["get", "l6_s"], 1],
  ["get", "l6_c"],
  LINHA6_CITY_BASE,
];

function decileColor(prop: string): Expr {
  return [
    "match",
    ["get", prop],
    ...DECILE_COLORS.flatMap((color, index) => [index, color]),
    "#888",
  ] as Expr;
}

function linha6Color(progress: number): Expr {
  return ["case", ["<=", ["get", "l6_s"], progress], ["get", "l6_c"], LINHA6_GRAY];
}

function colorFor(view: MapView, progress: number): Expr {
  if (
    view === "adensa" ||
    view === "adensagiro" ||
    view === "adensacidade" ||
    view === "adensacolunas"
  ) {
    return ADENSA_COLOR;
  }
  if (view === "linha6cidade" || view === "linha6colunas") return LINHA6_CITY_COLOR;
  if (view === "linha6" || view === "linha6centro") return linha6Color(progress);
  if (NEUTRAL_VIEWS.includes(view)) return FLAT_COLOR;
  return decileColor(view === "flat" || view === "mora" ? "d_mora" : "d_trab");
}

function cameraFor(view: MapView, progress: number): Camera {
  if (view === "flat") return BASE_CAMERA;
  if (view === "mora") return DATA_CAMERA;
  if (view === "centro") return CENTRO_CAMERA;
  if (view === "topo" || view === "reset") return TOPO_CAMERA;
  if (view === "linha6") return { ...LINHA6_CAMERA, center: linha6PointAt(progress) };
  if (view === "linha6centro") return LINHA6_CENTRO_CAMERA;
  if (view === "linha6cidade" || view === "adensacidade") return TOPO_CAMERA;
  if (view === "linha6colunas") return LINHA6_COLUNAS_CAMERA;
  if (view === "adensa") return ADENSA_CAMERA;
  if (view === "adensagiro") return ADENSA_GIRO_CAMERA;
  if (view === "adensacolunas") return ADENSA_COLUNAS_CAMERA;
  return TRAB_CAMERA;
}

function hideLabels(map: MapboxMap) {
  for (const layer of map.getStyle()?.layers ?? []) {
    if (layer.type === "symbol") {
      map.setLayoutProperty(layer.id, "visibility", "none");
    }
  }
}

function outerRing(feature: ZoneFeature) {
  return feature.geometry.type === "Polygon"
    ? feature.geometry.coordinates[0]
    : feature.geometry.coordinates[0][0];
}

export type OdStage = {
  setView: (view: MapView) => void;
  setTrainProgress: (progress: number) => void;
  setBuildingsProgress: (progress: number) => void;
  destroy: () => void;
};

export function attachOdStage(
  map: MapboxMap,
  options: { withExtras: boolean; initialView: MapView },
): OdStage {
  let cancelled = false;
  let applyInner: ((view: MapView) => void) | null = null;
  let currentView = options.initialView;
  let lastProgress = 0;
  let animRaf = 0;
  let train: TrainLayer | null = null;
  let buildings: BuildingsLayer | null = null;
  let curHeight: Expr = ["get", "h0"];

  const paint = (property: string, value: unknown) => {
    if (!map.getLayer(ZONES_LAYER_ID)) return;
    map.setPaintProperty(ZONES_LAYER_ID, property as "fill-extrusion-height", value as Expr);
  };

  hideLabels(map);

  const applyView = (view: MapView) => {
    if (!map.getLayer(ZONES_LAYER_ID)) return;
    const camera = cameraFor(view, lastProgress);
    map.easeTo({ ...camera, duration: 2600, essential: true });
    paint(
      "fill-extrusion-opacity",
      HIDDEN_ZONE_VIEWS.includes(view)
        ? 0
        : LAMINA_VIEWS.includes(view)
          ? LAMINA_OPACITY
          : 0.95,
    );
    train?.setVisible(view === "linha6" || view === "linha6centro");
    buildings?.setVisible(view === "adensa" || view === "adensagiro");
    if (!NEUTRAL_VIEWS.includes(view)) {
      paint("fill-extrusion-color", colorFor(view, lastProgress));
    }

    cancelAnimationFrame(animRaf);
    const fromExpr = curHeight;
    const toExpr: Expr = ["get", HEIGHT_PROP[view] ?? "h0"];
    const start = performance.now();
    const tick = (now: number) => {
      if (cancelled || !map.getLayer(ZONES_LAYER_ID)) return;
      const t = Math.min(1, (now - start) / 2200);
      const mix = easeInOutCubic(t);
      const blended: Expr = ["+", ["*", 1 - mix, fromExpr], ["*", mix, toExpr]];
      curHeight = blended;
      paint("fill-extrusion-height", blended);
      if (t < 1) {
        animRaf = requestAnimationFrame(tick);
      } else {
        curHeight = toExpr;
        if (NEUTRAL_VIEWS.includes(view)) paint("fill-extrusion-color", FLAT_COLOR);
      }
    };
    animRaf = requestAnimationFrame(tick);
  };

  void loadMockZones()
    .then((zones) => {
      if (cancelled || map.getSource(ZONES_SOURCE_ID)) return;
      map.addSource(ZONES_SOURCE_ID, { type: "geojson", data: zones });
      map.addLayer({
        id: ZONES_LAYER_ID,
        type: "fill-extrusion",
        source: ZONES_SOURCE_ID,
        paint: {
          "fill-extrusion-color": decileColor("d_mora"),
          "fill-extrusion-height": ["get", "h0"],
          "fill-extrusion-opacity": 0.95,
          "fill-extrusion-opacity-transition": { duration: 800 },
        },
      });

      if (options.withExtras) {
        train = createTrainLayer(map);
        map.addLayer(train);
        train.setProgress(lastProgress);
        const rings = zones.features
          .filter((feature) =>
            ADENSA_ZONE_NAMES.includes(feature.properties.nome ?? ""),
          )
          .map(outerRing);
        buildings = createBuildingsLayer(map, rings);
        map.addLayer(buildings);
      }

      applyInner = applyView;
      applyView(currentView);
    })
    .catch((error: unknown) => {
      console.error("Failed to build the housing map", error);
    });

  return {
    setView(view) {
      if (view === currentView && applyInner) return;
      currentView = view;
      applyInner?.(view);
    },
    setTrainProgress(progress) {
      train?.setProgress(progress);
      if (progress === lastProgress) return;
      lastProgress = progress;
      if (!map.getLayer(ZONES_LAYER_ID)) return;
      if (currentView === "linha6" || currentView === "linha6centro") {
        paint("fill-extrusion-color", linha6Color(progress));
      }
      // Não usar isStyleLoaded(): setPaintProperty deixa o estilo "sujo"
      // até o próximo frame e a câmera parava de seguir o trem.
      if (currentView === "linha6") {
        map.easeTo({
          center: linha6PointAt(progress),
          zoom: LINHA6_CAMERA.zoom,
          pitch: LINHA6_CAMERA.pitch,
          bearing: LINHA6_CAMERA.bearing,
          duration: 400,
          essential: true,
        });
      }
    },
    setBuildingsProgress(progress) {
      buildings?.setProgress(progress);
    },
    destroy() {
      cancelled = true;
      cancelAnimationFrame(animRaf);
      if (!map.getStyle()) return;
      if (map.getLayer(ZONES_LAYER_ID)) map.removeLayer(ZONES_LAYER_ID);
      if (train && map.getLayer(train.id)) map.removeLayer(train.id);
      if (buildings && map.getLayer(buildings.id)) map.removeLayer(buildings.id);
      if (map.getSource(ZONES_SOURCE_ID)) map.removeSource(ZONES_SOURCE_ID);
    },
  };
}
