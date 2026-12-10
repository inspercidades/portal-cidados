import type {
  ExpressionSpecification,
  Map as MapboxMap,
  MapSourceDataEvent,
} from "mapbox-gl";

import { type BuildingsLayer, createBuildingsLayer } from "./buildings-layer";
import {
  ADENSA_CAMERA,
  ADENSA_COLUNAS_CAMERA,
  ADENSA_GIRO_CAMERA,
  ADENSA_VIEWS,
  BASE_CAMERA,
  BUILDING_VIEWS,
  CAMERA_DURATION_MS,
  type Camera,
  CENTRO_CAMERA,
  COLOR_FADE_MS,
  DATA_CAMERA,
  HEIGHT_PROP,
  HEIGHT_TIMING,
  HIDDEN_ZONE_VIEWS,
  LAMINA_OPACITY,
  LAMINA_VIEWS,
  LINHA6,
  LINHA6_CAMERA,
  LINHA6_CENTRO_CAMERA,
  LINHA6_COLOR,
  LINHA6_COLUNAS_CAMERA,
  LINHA6_GRAY,
  LINHA6_LINE_LAYER_ID,
  LINHA6_LINE_VIEWS,
  LINHA6_PROGRESS_VIEWS,
  LINHA6_ROUTE,
  LINHA6_SOURCE_ID,
  LINHA6_STATIONS,
  LINHA6_STATIONS_LAYER_ID,
  type MapView,
  TOPO_CAMERA,
  TRAB_CAMERA,
  TRAIN_ALTITUDE,
  TRAIN_LIT_RAMP,
  TRAIN_VIEWS,
  ZONES_LAYER_ID,
  ZONES_OPACITY_FADE_MS,
  ZONES_SOURCE_ID,
} from "./map-config";
import {
  angleDelta,
  clamp01,
  easeInOutCubic,
  heightTiming,
  hexToRgb,
  litAmount,
  type Timing,
} from "./motion";
import {
  loadZones,
  outerRing,
  type ZoneFeature,
  type ZoneProps,
} from "./study-zones";
import { createTrainLayer, type TrainLayer } from "./train-layer";

type Expr = ExpressionSpecification;

/**
 * The paint never changes after the layer is added: every zone's height and
 * colour live in feature-state, which Mapbox writes into the tile buffers it
 * already has. Swapping a data-driven paint expression instead (what the
 * prototype did on every scroll event and on every frame of a morph) makes
 * Mapbox reload and re-triangulate every tile of the source, which is why the
 * blue patch trailed the train and view changes stuttered.
 *
 * The height falls back to `h_max` because Mapbox's worker evaluates the
 * expression without feature-state to size each tile for culling.
 */
const HEIGHT_EXPR: Expr = [
  "coalesce",
  ["feature-state", "h"],
  ["get", "h_max"],
];
const channel = (key: "r" | "g" | "b"): Expr => [
  "coalesce",
  ["feature-state", key],
  200,
];
const COLOR_EXPR: Expr = ["rgb", channel("r"), channel("g"), channel("b")];

const DEG = Math.PI / 180;

function cameraFor(view: MapView): Camera {
  if (view === "flat") return BASE_CAMERA;
  if (view === "mora") return DATA_CAMERA;
  if (view === "centro") return CENTRO_CAMERA;
  if (view === "topo" || view === "reset") return TOPO_CAMERA;
  if (view === "linha6") return LINHA6_CAMERA;
  if (view === "linha6centro") return LINHA6_CENTRO_CAMERA;
  if (view === "linha6cidade" || view === "adensacidade") return TOPO_CAMERA;
  if (view === "linha6colunas") return LINHA6_COLUNAS_CAMERA;
  if (view === "adensa") return ADENSA_CAMERA;
  if (view === "adensagiro") return ADENSA_GIRO_CAMERA;
  if (view === "adensacolunas") return ADENSA_COLUNAS_CAMERA;
  return TRAB_CAMERA;
}

function opacityFor(view: MapView) {
  if (HIDDEN_ZONE_VIEWS.includes(view)) return 0;
  return LAMINA_VIEWS.includes(view) ? LAMINA_OPACITY : 0.95;
}

function lerpCamera(from: Camera, to: Camera, k: number): Camera {
  return {
    center: [
      from.center[0] + (to.center[0] - from.center[0]) * k,
      from.center[1] + (to.center[1] - from.center[1]) * k,
    ],
    zoom: from.zoom + (to.zoom - from.zoom) * k,
    pitch: from.pitch + (to.pitch - from.pitch) * k,
    bearing: from.bearing + angleDelta(from.bearing, to.bearing) * k,
  };
}

function hideLabels(map: MapboxMap) {
  for (const layer of map.getStyle()?.layers ?? []) {
    if (layer.type === "symbol") {
      map.setLayoutProperty(layer.id, "visibility", "none");
    }
  }
}

function palette(zones: ZoneFeature[], pick: (props: ZoneProps) => string) {
  const out = new Uint8Array(zones.length * 3);
  zones.forEach((zone, index) => {
    out.set(hexToRgb(pick(zone.properties)), index * 3);
  });
  return out;
}

function mean(values: Float32Array) {
  let sum = 0;
  for (const value of values) sum += value;
  return values.length ? sum / values.length : 0;
}

/** Runs `task` when the main thread is idle, so it does not stall a scroll. */
function whenIdle(task: () => void) {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(task, { timeout: 1500 });
  } else {
    window.setTimeout(task, 50);
  }
}

export type OdStageStats = {
  view: MapView;
  zoom: number;
  pitch: number;
  bearing: number;
  trainProgress: number;
  /** Feature-state writes since the stage was created. */
  stateWrites: number;
  /** Zone tiles (re)loaded since the stage was created. */
  tileLoads: number;
  tilesLoaded: boolean;
  extras: boolean;
};

export type OdStage = {
  setView: (view: MapView) => void;
  setTrainProgress: (progress: number) => void;
  setBuildingsProgress: (progress: number) => void;
  /** Builds the train and the buildings. Safe to call more than once. */
  loadExtras: () => void;
  stats: () => OdStageStats;
  destroy: () => void;
};

type Tween = Timing & { start: number };

export function attachOdStage(
  map: MapboxMap,
  options: { withExtras: boolean; initialView: MapView },
): OdStage {
  // Mapbox Standard ships 3D terrain. Each extruded zone sits on one flat
  // base, so hills poke through low zones as white patches. Keep the ground
  // flat, as map-config.ts intends.
  map.setTerrain(null);
  let cancelled = false;
  let ready = false;
  let view = options.initialView;
  let trainProgress = 0;
  let buildingsProgress = 0;
  let extrasWanted = false;
  let extrasBuilt = false;
  let train: TrainLayer | null = null;
  let buildings: BuildingsLayer | null = null;
  let rings: number[][][] = [];
  const counters = { stateWrites: 0, tileLoads: 0 };

  // Per-zone state. Colours are packed as r, g, b triplets.
  let props: ZoneProps[] = [];
  let count = 0;
  let curH = new Float32Array(0);
  let fromH = new Float32Array(0);
  let toH = new Float32Array(0);
  let curC = new Float32Array(0);
  let fromC = new Float32Array(0);
  let sentH = new Int32Array(0);
  let sentC = new Int16Array(0);
  let along = new Float32Array(0);
  let colors: Record<"mora" | "trab" | "adensa" | "l6", Uint8Array> | null =
    null;
  const gray = hexToRgb(LINHA6_GRAY);
  const target = new Float32Array(3);

  let heightTween: Tween | null = null;
  let colorTween: Tween | null = null;
  let cameraTween: { from: Camera; start: number } | null = null;
  let raf = 0;

  hideLabels(map);

  const onSourceData = (event: MapSourceDataEvent) => {
    if (event.sourceId === ZONES_SOURCE_ID && event.tile) counters.tileLoads++;
  };
  map.on("sourcedata", onSourceData);

  /** Colour zone `index` should have in `view`, written into `target`. */
  const targetColor = (index: number) => {
    const o = index * 3;
    if (!colors) return;
    let source: Uint8Array;
    if (ADENSA_VIEWS.includes(view)) {
      source = colors.adensa;
    } else if (view === "linha6cidade" || view === "linha6colunas") {
      source = colors.l6;
    } else if (LINHA6_PROGRESS_VIEWS.includes(view) && !props[index].inSample) {
      source = colors.l6;
    } else if (LINHA6_PROGRESS_VIEWS.includes(view)) {
      const lit = litAmount(along[index], trainProgress, TRAIN_LIT_RAMP);
      for (let k = 0; k < 3; k++) {
        target[k] = gray[k] + (colors.l6[o + k] - gray[k]) * lit;
      }
      return;
    } else if (HIDDEN_ZONE_VIEWS.includes(view)) {
      // Keep whatever colour the zones had while they fade out.
      target[0] = fromC[o];
      target[1] = fromC[o + 1];
      target[2] = fromC[o + 2];
      return;
    } else if (view === "flat" || view === "mora") {
      source = colors.mora;
    } else {
      source = colors.trab;
    }
    target[0] = source[o];
    target[1] = source[o + 1];
    target[2] = source[o + 2];
  };

  const readCamera = (): Camera => {
    const center = map.getCenter();
    return {
      center: [center.lng, center.lat],
      zoom: map.getZoom(),
      pitch: map.getPitch(),
      bearing: map.getBearing(),
    };
  };

  /**
   * Camera locked on the train. The model flies above the zones, so aim at
   * the ground point the train appears over at this pitch, not at the point
   * right below it; otherwise the train sits well above the middle.
   */
  const followCamera = (): Camera => {
    const [lng, lat] = LINHA6.pointAt(trainProgress);
    const altitude = train?.focusAltitude() ?? TRAIN_ALTITUDE + 250;
    const shift = altitude * Math.tan(LINHA6_CAMERA.pitch * DEG);
    const bearing = LINHA6_CAMERA.bearing * DEG;
    return {
      ...LINHA6_CAMERA,
      center: [
        lng + (Math.sin(bearing) * shift) / (111_320 * Math.cos(lat * DEG)),
        lat + (Math.cos(bearing) * shift) / 110_574,
      ],
    };
  };

  /**
   * Advances every animation to `now` and pushes what changed. Returns true
   * while something is still moving.
   */
  const step = (now: number, moveCamera: boolean) => {
    if (!ready || cancelled || !map.getSource(ZONES_SOURCE_ID)) return false;

    const hk = heightTween
      ? easeInOutCubic(
          clamp01(
            (now - heightTween.start - heightTween.delay) /
              heightTween.duration,
          ),
        )
      : 1;
    const ck = colorTween
      ? easeInOutCubic(clamp01((now - colorTween.start) / colorTween.duration))
      : 1;

    for (let i = 0; i < count; i++) {
      const h = hk >= 1 ? toH[i] : fromH[i] + (toH[i] - fromH[i]) * hk;
      curH[i] = h;
      targetColor(i);
      const o = i * 3;
      for (let k = 0; k < 3; k++) {
        curC[o + k] =
          ck >= 1 ? target[k] : fromC[o + k] + (target[k] - fromC[o + k]) * ck;
      }
      const hq = Math.round(h);
      const r = Math.round(curC[o]);
      const g = Math.round(curC[o + 1]);
      const b = Math.round(curC[o + 2]);
      if (
        hq !== sentH[i] ||
        r !== sentC[o] ||
        g !== sentC[o + 1] ||
        b !== sentC[o + 2]
      ) {
        map.setFeatureState(
          { source: ZONES_SOURCE_ID, id: i },
          { h: hq, r, g, b },
        );
        sentH[i] = hq;
        sentC[o] = r;
        sentC[o + 1] = g;
        sentC[o + 2] = b;
        counters.stateWrites++;
      }
    }
    if (hk >= 1) heightTween = null;
    if (ck >= 1) colorTween = null;

    if (moveCamera && TRAIN_VIEWS.includes(view)) {
      const locked = followCamera();
      if (cameraTween) {
        const k = easeInOutCubic(
          clamp01((now - cameraTween.start) / CAMERA_DURATION_MS),
        );
        map.jumpTo(lerpCamera(cameraTween.from, locked, k));
        if (k >= 1) cameraTween = null;
      } else {
        map.jumpTo(locked);
      }
    }

    return Boolean(heightTween || colorTween || cameraTween);
  };

  const loop = (now: number) => {
    raf = 0;
    if (step(now, Boolean(cameraTween))) schedule();
  };
  function schedule() {
    if (!raf && !cancelled) raf = requestAnimationFrame(loop);
  }

  const applyView = (next: MapView, first: boolean) => {
    const previous = view;
    view = next;
    const now = performance.now();
    const hidden = HIDDEN_ZONE_VIEWS.includes(next);
    const snap = first || HIDDEN_ZONE_VIEWS.includes(previous) || hidden;

    map.setPaintProperty(
      ZONES_LAYER_ID,
      "fill-extrusion-opacity",
      opacityFor(next),
    );

    // Heights: morph from wherever each zone is right now, so an interrupted
    // transition continues smoothly. While hidden, jump instead of morphing
    // behind a fade.
    fromH.set(curH);
    if (hidden) {
      toH.set(curH);
    } else {
      const key = HEIGHT_PROP[next] as keyof ZoneProps;
      for (let i = 0; i < count; i++) toH[i] = props[i][key] as number;
    }
    if (snap) {
      heightTween = null;
    } else {
      heightTween = {
        start: now,
        ...heightTiming(mean(fromH), mean(toH), HEIGHT_TIMING),
      };
    }

    fromC.set(curC);
    colorTween = snap
      ? null
      : { start: now, delay: 0, duration: COLOR_FADE_MS };

    if (TRAIN_VIEWS.includes(next)) {
      cameraTween = first ? null : { from: readCamera(), start: now };
    } else {
      cameraTween = null;
      if (first) map.jumpTo(cameraFor(next));
      else
        map.easeTo({
          ...cameraFor(next),
          duration: CAMERA_DURATION_MS,
          essential: true,
        });
    }

    train?.setVisible(TRAIN_VIEWS.includes(next));
    buildings?.setVisible(BUILDING_VIEWS.includes(next));
    showLine(LINHA6_LINE_VIEWS.includes(next));

    if (step(now, true)) schedule();
  };

  const showLine = (visible: boolean) => {
    if (!map.getLayer(LINHA6_LINE_LAYER_ID)) return;
    const value = visible ? 1 : 0;
    map.setPaintProperty(LINHA6_LINE_LAYER_ID, "line-opacity", value);
    map.setPaintProperty(LINHA6_STATIONS_LAYER_ID, "circle-opacity", value);
    map.setPaintProperty(
      LINHA6_STATIONS_LAYER_ID,
      "circle-stroke-opacity",
      value,
    );
  };

  /** Line 6 and its 15 stations, flat on the ground under the train. */
  const addLine = () => {
    const fade = { duration: ZONES_OPACITY_FADE_MS };
    map.addSource(LINHA6_SOURCE_ID, {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: LINHA6_ROUTE },
          },
          ...LINHA6_STATIONS.map((coordinates) => ({
            type: "Feature" as const,
            properties: {},
            geometry: { type: "Point" as const, coordinates },
          })),
        ],
      },
    });
    map.addLayer({
      id: LINHA6_LINE_LAYER_ID,
      type: "line",
      source: LINHA6_SOURCE_ID,
      filter: ["==", ["geometry-type"], "LineString"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": LINHA6_COLOR,
        "line-width": ["interpolate", ["linear"], ["zoom"], 9, 2, 13, 4],
        "line-opacity": 0,
        "line-opacity-transition": fade,
      },
    });
    map.addLayer({
      id: LINHA6_STATIONS_LAYER_ID,
      type: "circle",
      source: LINHA6_SOURCE_ID,
      filter: ["==", ["geometry-type"], "Point"],
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 2.5, 13, 5],
        "circle-color": "#ffffff",
        "circle-stroke-color": LINHA6_COLOR,
        "circle-stroke-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          9,
          1.5,
          13,
          2.5,
        ],
        "circle-opacity": 0,
        "circle-stroke-opacity": 0,
        "circle-opacity-transition": fade,
        "circle-stroke-opacity-transition": fade,
      },
    });
  };

  const buildExtras = () => {
    if (!options.withExtras || !extrasWanted || extrasBuilt || !ready) return;
    extrasBuilt = true;
    whenIdle(() => {
      if (cancelled || !map.getStyle()) return;
      train = createTrainLayer(map, LINHA6);
      map.addLayer(train);
      train.setProgress(trainProgress);
      train.setVisible(TRAIN_VIEWS.includes(view));
      buildings = createBuildingsLayer(map, rings);
      map.addLayer(buildings);
      buildings.setProgress(buildingsProgress);
      buildings.setVisible(BUILDING_VIEWS.includes(view));
    });
  };

  void loadZones()
    .then((zones) => {
      if (cancelled || map.getSource(ZONES_SOURCE_ID)) return;
      const features = zones.features;
      count = features.length;
      props = features.map((feature) => feature.properties);
      curH = new Float32Array(count);
      fromH = new Float32Array(count);
      toH = new Float32Array(count);
      curC = new Float32Array(count * 3);
      fromC = new Float32Array(count * 3);
      sentH = new Int32Array(count).fill(-1);
      sentC = new Int16Array(count * 3).fill(-1);
      along = Float32Array.from(props, (p) => p.l6_s);
      colors = {
        mora: palette(features, (p) => p.c_mora),
        trab: palette(features, (p) => p.c_trab),
        adensa: palette(features, (p) => p.c_ad),
        l6: palette(features, (p) => p.c_l6),
      };
      rings = features
        .filter((feature) => feature.properties.densified)
        .map(outerRing);

      map.addSource(ZONES_SOURCE_ID, { type: "geojson", data: zones });
      map.addLayer({
        id: ZONES_LAYER_ID,
        type: "fill-extrusion",
        source: ZONES_SOURCE_ID,
        paint: {
          "fill-extrusion-color": COLOR_EXPR,
          "fill-extrusion-height": HEIGHT_EXPR,
          "fill-extrusion-opacity": opacityFor(view),
          "fill-extrusion-opacity-transition": {
            duration: ZONES_OPACITY_FADE_MS,
          },
        },
      });
      if (options.withExtras) addLine();

      ready = true;
      applyView(view, true);
      buildExtras();
    })
    .catch((error: unknown) => {
      console.error("Failed to build the housing map", error);
    });

  return {
    setView(next) {
      if (next === view && ready) return;
      if (!ready) {
        view = next;
        return;
      }
      applyView(next, false);
    },
    setTrainProgress(progress) {
      if (progress === trainProgress) return;
      trainProgress = progress;
      train?.setProgress(progress);
      if (!ready) return;
      // Train, blue patch and camera move in the same call, so they land in
      // the same rendered frame.
      if (LINHA6_PROGRESS_VIEWS.includes(view) || TRAIN_VIEWS.includes(view)) {
        if (step(performance.now(), true)) schedule();
      }
    },
    setBuildingsProgress(progress) {
      buildingsProgress = progress;
      buildings?.setProgress(progress);
    },
    loadExtras() {
      extrasWanted = true;
      buildExtras();
    },
    stats() {
      return {
        view,
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        bearing: map.getBearing(),
        trainProgress,
        stateWrites: counters.stateWrites,
        tileLoads: counters.tileLoads,
        tilesLoaded: map.areTilesLoaded(),
        extras: Boolean(train && buildings),
      };
    },
    destroy() {
      cancelled = true;
      cancelAnimationFrame(raf);
      map.off("sourcedata", onSourceData);
      if (!map.getStyle()) return;
      if (train && map.getLayer(train.id)) map.removeLayer(train.id);
      if (buildings && map.getLayer(buildings.id)) {
        map.removeLayer(buildings.id);
      }
      for (const id of [LINHA6_STATIONS_LAYER_ID, LINHA6_LINE_LAYER_ID]) {
        if (map.getLayer(id)) map.removeLayer(id);
      }
      if (map.getSource(LINHA6_SOURCE_ID)) map.removeSource(LINHA6_SOURCE_ID);
      if (map.getLayer(ZONES_LAYER_ID)) map.removeLayer(ZONES_LAYER_ID);
      if (map.getSource(ZONES_SOURCE_ID)) map.removeSource(ZONES_SOURCE_ID);
    },
  };
}
