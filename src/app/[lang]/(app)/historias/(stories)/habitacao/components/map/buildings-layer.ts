import mapboxgl, {
  type CustomLayerInterface,
  type Map as MapboxMap,
} from "mapbox-gl";
import * as THREE from "three";
import studySummary from "../../data/estudo/resumo.json";
import {
  BUILDINGS_APPEAR_MS,
  BUILDINGS_HIDE_MS,
  BUILDINGS_LAYER_ID,
  BUILDINGS_SCROLL_TAU_MS,
} from "./map-config";
import { damp } from "./motion";

/**
 * Procedural center buildings for the housing scenario. Blocks sit inside
 * the eight OD zones that receive the shock in the study. Growth is done in
 * the shader so the mesh can appear, then rise again as the next card
 * scrolls in.
 *
 * The buildings are an illustration, not the study's building stock. Only
 * one number is taken from the study: the floor area of the buildings that
 * rise on scroll is the scenario's increase over the existing stock (+27.9%,
 * the shock applied to the eight zones).
 */
export const NEW_FLOOR_AREA_RATIO = studySummary.adensamento.taxaAdensamento;

const CENTRO_CLUSTERS: { center: [number, number]; rot: number }[] = [
  { center: [-46.634, -23.55], rot: -0.45 },
  { center: [-46.643, -23.543], rot: 0.2 },
  { center: [-46.652, -23.537], rot: -0.15 },
];

const CENTRO_CORE_M = 1400;
const FLOOR_M = 14;
const BAY_M = 16;
const BLOCK_M = 240;
const STREET_M = 60;
const LOT_GAP_M = 12;
const TILE_U_M = BAY_M * 4;
const TILE_V_M = FLOOR_M * 4;

type Rgb = [number, number, number];
type FacadeKind = "resid" | "glass" | "old";

const FACADES: { kind: FacadeKind; wall: Rgb }[] = [
  { kind: "resid", wall: [233, 223, 204] },
  { kind: "resid", wall: [229, 229, 225] },
  { kind: "resid", wall: [214, 190, 168] },
  { kind: "resid", wall: [198, 206, 211] },
  { kind: "glass", wall: [88, 112, 133] },
  { kind: "glass", wall: [98, 120, 116] },
  { kind: "old", wall: [198, 185, 163] },
  { kind: "old", wall: [172, 168, 160] },
];

const RESID_FACADES = [0, 1, 2, 3];
const GLASS_FACADES = [4, 5];
const OLD_FACADES = [6, 7];

function prand(i: number, salt: number) {
  const value = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

const rgba = ([r, g, b]: Rgb, k = 1, a = 1) =>
  `rgba(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${
    Math.min(255, b * k) | 0
  },${a})`;

function facadeTexture(kind: FacadeKind, wall: Rgb, seed: number) {
  const size = 256;
  const cell = size / 4;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = rgba(wall);
  ctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 4; row++) {
    const y = row * cell;
    if (kind === "glass") {
      const gradient = ctx.createLinearGradient(0, y, 0, y + cell * 0.8);
      gradient.addColorStop(0, rgba(wall, 1.45));
      gradient.addColorStop(1, rgba(wall, 0.92));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, y, size, cell * 0.8);
      ctx.fillStyle = rgba(wall, 0.62);
      ctx.fillRect(0, y + cell * 0.8, size, cell * 0.2);
    }
    for (let col = 0; col < 4; col++) {
      const k = seed * 97 + row * 4 + col;
      const x = col * cell;
      const lit = prand(k, 3) > 0.94;
      const jit = 0.82 + prand(k, 7) * 0.3;
      if (kind === "glass") {
        for (let half = 0; half < 2; half++) {
          const px = x + half * (cell / 2);
          ctx.fillStyle = lit
            ? "rgba(255,236,196,0.45)"
            : `rgba(255,255,255,${(prand(k * 2 + half, 13) * 0.1).toFixed(3)})`;
          ctx.fillRect(px, y, cell / 2, cell * 0.8);
          ctx.fillStyle = "rgba(225,233,240,0.6)";
          ctx.fillRect(px, y, 2, cell);
        }
      } else if (kind === "resid") {
        ctx.fillStyle = lit ? "rgb(240,226,190)" : rgba([62, 74, 88], jit);
        ctx.fillRect(x + 9, y + 14, 46, 34);
        if (!lit) {
          ctx.fillStyle = "rgba(255,255,255,0.16)";
          ctx.fillRect(x + 9, y + 14, 46, 6);
        }
        if ((col + seed) % 2 === 0) {
          ctx.fillStyle = rgba(wall, 1.1, 0.75);
          ctx.fillRect(x + 4, y + 38, 56, 9);
          ctx.fillStyle = rgba(wall, 1.15);
          ctx.fillRect(x + 3, y + 47, 58, 4);
          ctx.fillStyle = "rgba(0,0,0,0.2)";
          ctx.fillRect(x + 3, y + 51, 58, 4);
        } else if (prand(k, 17) > 0.6) {
          ctx.fillStyle = "rgb(214,216,214)";
          ctx.fillRect(x + 44, y + 41, 9, 6);
        }
      } else {
        for (const wx of [x + 10, x + 38]) {
          ctx.fillStyle = rgba(wall, 1.14);
          ctx.fillRect(wx - 2, y + 9, 20, 4);
          ctx.fillStyle = lit ? "rgb(236,220,180)" : rgba([54, 60, 68], jit);
          ctx.fillRect(wx, y + 13, 16, 38);
          ctx.fillStyle = "rgba(0,0,0,0.18)";
          ctx.fillRect(wx - 1, y + 51, 18, 3);
        }
      }
    }
    if (kind !== "glass") {
      ctx.fillStyle = rgba(wall, 1.06);
      ctx.fillRect(0, y + cell - 5, size, 5);
    }
  }

  if (kind === "old") {
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(60,52,44,${(0.04 + prand(i, seed + 31) * 0.05).toFixed(3)})`;
      ctx.fillRect(
        prand(i, seed + 33) * size,
        prand(i, seed + 35) * size * 0.5,
        3 + prand(i, seed + 37) * 8,
        size * (0.3 + prand(i, seed + 39) * 0.7),
      );
    }
  }

  const image = ctx.getImageData(0, 0, size, size);
  let state = ((seed + 1) * 2654435761) >>> 0;
  for (let i = 0; i < image.data.length; i += 4) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const noise = ((state >>> 24) / 255 - 0.5) * 14;
    image.data[i] += noise;
    image.data[i + 1] += noise;
    image.data[i + 2] += noise;
  }
  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const GROW_VERT_DECL = /* glsl */ `
attribute float aStage;
attribute float aDelay;
attribute float aTint;
uniform float uAppear;
uniform float uScroll;
varying float vH;
varying float vTint;
`;
const GROW_VERT_BODY = /* glsl */ `
#include <begin_vertex>
float gA = smoothstep(aDelay * 0.5, aDelay * 0.5 + 0.5, uAppear);
float gS = aStage < 0.5 ? 1.0 : smoothstep(aDelay * 0.7, aDelay * 0.7 + 0.3, uScroll);
float grow = gA * gS;
vH = position.y;
vTint = aTint;
transformed.y = grow < 0.002 ? -60.0 : transformed.y * grow;
`;
const GROW_FRAG_DECL = /* glsl */ `
varying float vH;
varying float vTint;
`;
const GROW_FRAG_BODY = /* glsl */ `
#include <color_fragment>
diffuseColor.rgb *= vTint * mix(0.68, 1.0, smoothstep(0.0, 90.0, vH));
`;

type GeoBuilder = {
  pos: number[];
  nor: number[];
  uv: number[];
  stage: number[];
  delay: number[];
  tint: number[];
};
type GrowMeta = {
  stage: number;
  delay: number;
  tint: number;
  heightScale: number;
};
type V3 = [number, number, number];

const newBuilder = (): GeoBuilder => ({
  pos: [],
  nor: [],
  uv: [],
  stage: [],
  delay: [],
  tint: [],
});

function pushQuad(
  builder: GeoBuilder,
  points: V3[],
  uv: [number, number][],
  normal: V3,
  meta: GrowMeta,
) {
  const e1 = [
    points[1][0] - points[0][0],
    points[1][1] - points[0][1],
    points[1][2] - points[0][2],
  ];
  const e2 = [
    points[2][0] - points[0][0],
    points[2][1] - points[0][1],
    points[2][2] - points[0][2],
  ];
  const cx = e1[1] * e2[2] - e1[2] * e2[1];
  const cy = e1[2] * e2[0] - e1[0] * e2[2];
  const cz = e1[0] * e2[1] - e1[1] * e2[0];
  const order =
    cx * normal[0] + cy * normal[1] + cz * normal[2] >= 0
      ? [0, 1, 2, 0, 2, 3]
      : [0, 2, 1, 0, 3, 2];
  for (const index of order) {
    builder.pos.push(
      points[index][0],
      points[index][1] * meta.heightScale,
      points[index][2],
    );
    builder.nor.push(normal[0], normal[1], normal[2]);
    builder.uv.push(uv[index][0], uv[index][1]);
    builder.stage.push(meta.stage);
    builder.delay.push(meta.delay);
    builder.tint.push(meta.tint);
  }
}

function pushPrism(
  walls: GeoBuilder,
  top: GeoBuilder,
  cx: number,
  cz: number,
  width: number,
  depth: number,
  rot: number,
  y0: number,
  y1: number,
  uOff: number,
  meta: GrowMeta,
) {
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const local: [number, number][] = [
    [-width / 2, -depth / 2],
    [width / 2, -depth / 2],
    [width / 2, depth / 2],
    [-width / 2, depth / 2],
  ];
  const corners = local.map(
    ([x, z]) => [cx + x * cos - z * sin, cz + x * sin + z * cos] as const,
  );
  let u = uOff;
  for (let i = 0; i < 4; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 4];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let nx = (b[1] - a[1]) / len;
    let nz = -(b[0] - a[0]) / len;
    if (nx * ((a[0] + b[0]) / 2 - cx) + nz * ((a[1] + b[1]) / 2 - cz) < 0) {
      nx = -nx;
      nz = -nz;
    }
    const u0 = u / TILE_U_M;
    const u1 = (u + len) / TILE_U_M;
    const v0 = y0 / TILE_V_M;
    const v1 = y1 / TILE_V_M;
    pushQuad(
      walls,
      [
        [a[0], y0, a[1]],
        [b[0], y0, b[1]],
        [b[0], y1, b[1]],
        [a[0], y1, a[1]],
      ],
      [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ],
      [nx, 0, nz],
      meta,
    );
    u += len;
  }
  pushQuad(
    top,
    corners.map(([x, z]) => [x, y1, z] as V3),
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    [0, 1, 0],
    meta,
  );
}

/**
 * Floor area of a lot, in floors × footprint. Mirrors the dimensions drawn by
 * addBuilding (same prand salts), without the roof gear.
 */
function floorArea(
  type: "tower" | "low" | "old" | "resid",
  width: number,
  depth: number,
  edge: number,
  k: number,
) {
  if (type === "tower") {
    const towerWidth = width * (0.6 + prand(k, 21) * 0.15);
    const towerDepth = depth * (0.6 + prand(k, 22) * 0.15);
    const floors = Math.round((20 + prand(k, 23) * 18) * (1 - 0.3 * edge));
    const crownReduction = prand(k, 25) < 0.35 ? 4 * (1 - 0.78 ** 2) : 0;
    return (
      width * depth * 3 +
      towerWidth * towerDepth * (floors - 3 - crownReduction)
    );
  }
  const floors =
    type === "resid"
      ? Math.round((9 + prand(k, 23) * 15) * (1 - 0.35 * edge))
      : type === "old"
        ? Math.round(5 + prand(k, 23) * 8)
        : Math.round(3 + prand(k, 23) * 1.5);
  return width * depth * floors;
}

export type BuildingsLayer = CustomLayerInterface & {
  setVisible: (visible: boolean) => void;
  setProgress: (progress: number) => void;
};

export function createBuildingsLayer(
  map: MapboxMap,
  zoneRings: number[][][],
): BuildingsLayer {
  const camera = new THREE.Camera();
  const scene = new THREE.Scene();
  let renderer: THREE.WebGLRenderer | null = null;

  const anchor = mapboxgl.MercatorCoordinate.fromLngLat(
    CENTRO_CLUSTERS[0].center,
    0,
  );
  const meters = anchor.meterInMercatorCoordinateUnits();
  const local = new THREE.Matrix4()
    .makeTranslation(anchor.x, anchor.y, anchor.z ?? 0)
    .scale(new THREE.Vector3(meters, -meters, meters))
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));

  const uAppear = { value: 0 };
  const uScroll = { value: 0 };
  const growMaterial = (params: THREE.MeshLambertMaterialParameters) => {
    const material = new THREE.MeshLambertMaterial(params);
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uAppear = uAppear;
      shader.uniforms.uScroll = uScroll;
      shader.vertexShader =
        GROW_VERT_DECL +
        shader.vertexShader.replace("#include <begin_vertex>", GROW_VERT_BODY);
      shader.fragmentShader =
        GROW_FRAG_DECL +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          GROW_FRAG_BODY,
        );
    };
    return material;
  };

  const wallBuilders = FACADES.map(() => newBuilder());
  const roofBuilder = newBuilder();
  const tileRoofBuilder = newBuilder();
  const detailBuilder = newBuilder();

  const pick = (list: number[], k: number, salt: number) =>
    list[Math.floor(prand(k, salt) * list.length) % list.length];

  const addRoofGear = (
    cx: number,
    cz: number,
    width: number,
    depth: number,
    rot: number,
    y: number,
    meta: GrowMeta,
    k: number,
  ) => {
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const at = (ox: number, oz: number) =>
      [cx + ox * cos - oz * sin, cz + ox * sin + oz * cos] as const;
    const ox = (prand(k, 61) - 0.5) * width * 0.35;
    const oz = (prand(k, 62) - 0.5) * depth * 0.35;
    const [gx, gz] = at(ox, oz);
    pushPrism(
      detailBuilder,
      detailBuilder,
      gx,
      gz,
      Math.min(34, width * 0.3),
      Math.min(26, depth * 0.3),
      rot,
      y,
      y + 14,
      0,
      meta,
    );
    if (prand(k, 63) < 0.7) {
      const [tx, tz] = at(-ox * 0.9, -oz * 0.9);
      pushPrism(
        detailBuilder,
        detailBuilder,
        tx,
        tz,
        Math.min(24, width * 0.22),
        Math.min(16, depth * 0.18),
        rot,
        y,
        y + 18,
        0,
        meta,
      );
    }
  };

  let planning = true;
  const plans: { k: number; canBeNew: boolean; area: number }[] = [];
  const newLots = new Set<number>();
  let newHeightScale = 1;

  const addBuilding = (
    cx: number,
    cz: number,
    lotWidth: number,
    lotDepth: number,
    rot: number,
    edge: number,
    big: boolean,
    k: number,
  ) => {
    const towerP = (big ? 0.42 : 0.1) * (1 - edge) + 0.04;
    const lowP = 0.06 + 0.3 * edge;
    const roll = prand(k, 11);
    const type =
      roll < towerP
        ? "tower"
        : roll < towerP + lowP
          ? "low"
          : prand(k, 12) < 0.38
            ? "old"
            : "resid";
    const isNew = newLots.has(k);
    const meta: GrowMeta = {
      stage: isNew ? 1 : 0,
      delay: isNew
        ? Math.min(1, edge * 0.6 + prand(k, 14) * 0.4)
        : prand(k, 14),
      tint: 0.9 + prand(k, 15) * 0.14,
      heightScale: isNew ? newHeightScale : 1,
    };
    const uOff = prand(k, 16) * TILE_U_M;
    const fill =
      type === "old" || type === "low"
        ? 0.92 + prand(k, 17) * 0.06
        : 0.84 + prand(k, 17) * 0.12;
    const width = lotWidth * fill;
    const depth = lotDepth * fill;
    const sx = (lotWidth - width) * (prand(k, 18) - 0.5);
    const sz = (lotDepth - depth) * (prand(k, 19) - 0.5);
    const px = cx + sx * Math.cos(rot) - sz * Math.sin(rot);
    const pz = cz + sx * Math.sin(rot) + sz * Math.cos(rot);

    if (planning) {
      plans.push({
        k,
        canBeNew: type === "tower" || type === "resid",
        area: floorArea(type, width, depth, edge, k),
      });
      return;
    }

    if (type === "tower") {
      const podium = 3 * FLOOR_M;
      pushPrism(
        wallBuilders[pick(OLD_FACADES, k, 20)],
        roofBuilder,
        px,
        pz,
        width,
        depth,
        rot,
        0,
        podium,
        uOff,
        meta,
      );
      const towerWidth = width * (0.6 + prand(k, 21) * 0.15);
      const towerDepth = depth * (0.6 + prand(k, 22) * 0.15);
      const top =
        Math.round((20 + prand(k, 23) * 18) * (1 - 0.3 * edge)) * FLOOR_M;
      const glass = wallBuilders[pick(GLASS_FACADES, k, 24)];
      if (prand(k, 25) < 0.35) {
        const crown = top - 4 * FLOOR_M;
        pushPrism(
          glass,
          roofBuilder,
          px,
          pz,
          towerWidth,
          towerDepth,
          rot,
          podium,
          crown,
          uOff,
          meta,
        );
        pushPrism(
          glass,
          roofBuilder,
          px,
          pz,
          towerWidth * 0.78,
          towerDepth * 0.78,
          rot,
          crown,
          top,
          uOff,
          meta,
        );
        addRoofGear(
          px,
          pz,
          towerWidth * 0.78,
          towerDepth * 0.78,
          rot,
          top,
          meta,
          k,
        );
      } else {
        pushPrism(
          glass,
          roofBuilder,
          px,
          pz,
          towerWidth,
          towerDepth,
          rot,
          podium,
          top,
          uOff,
          meta,
        );
        addRoofGear(px, pz, towerWidth, towerDepth, rot, top, meta, k);
      }
      return;
    }

    const floors =
      type === "resid"
        ? Math.round((9 + prand(k, 23) * 15) * (1 - 0.35 * edge))
        : type === "old"
          ? Math.round(5 + prand(k, 23) * 8)
          : Math.round(3 + prand(k, 23) * 1.5);
    const facade =
      type === "resid"
        ? pick(RESID_FACADES, k, 24)
        : type === "old"
          ? pick(OLD_FACADES, k, 24)
          : pick([...RESID_FACADES, ...OLD_FACADES], k, 24);
    const top = floors * FLOOR_M;
    pushPrism(
      wallBuilders[facade],
      type === "low" ? tileRoofBuilder : roofBuilder,
      px,
      pz,
      width,
      depth,
      rot,
      0,
      top,
      uOff,
      meta,
    );
    if (type !== "low") addRoofGear(px, pz, width, depth, rot, top, meta, k);
  };

  const toLocal = (lngLat: [number, number]) => {
    const coord = mapboxgl.MercatorCoordinate.fromLngLat(lngLat, 0);
    return [
      (coord.x - anchor.x) / meters,
      (coord.y - anchor.y) / meters,
    ] as const;
  };
  const rings = zoneRings.map((ring) =>
    ring.map(([lng, lat]) => toLocal([lng, lat])),
  );
  const insideZones = (x: number, z: number) =>
    rings.some((ring) => {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, zi] = ring[i];
        const [xj, zj] = ring[j];
        if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) {
          inside = !inside;
        }
      }
      return inside;
    });
  const clusters = CENTRO_CLUSTERS.map((cluster) => {
    const [x, z] = toLocal(cluster.center);
    return {
      x,
      z,
      cos: Math.cos(cluster.rot),
      sin: Math.sin(cluster.rot),
      rot: cluster.rot,
    };
  });
  const nearestCluster = (x: number, z: number) => {
    let best = 0;
    clusters.forEach((cluster, index) => {
      if (
        Math.hypot(cluster.x - x, cluster.z - z) <
        Math.hypot(clusters[best].x - x, clusters[best].z - z)
      ) {
        best = index;
      }
    });
    return best;
  };

  const pitch = BLOCK_M + STREET_M;
  const layOut = () => {
    const blocks: { x: number; z: number }[] = [];
    let lot = 0;
    clusters.forEach((cluster, clusterIndex) => {
      const { cos, sin } = cluster;
      const n = Math.ceil(2600 / pitch);
      for (let gi = -n; gi <= n; gi++) {
        for (let gj = -n; gj <= n; gj++) {
          const seed = clusterIndex * 10000 + (gi + n) * 100 + (gj + n);
          const lu = gi * pitch;
          const lv = gj * pitch;
          const bx = cluster.x + lu * cos - lv * sin;
          const bz = cluster.z + lu * sin + lv * cos;
          if (nearestCluster(bx, bz) !== clusterIndex || !insideZones(bx, bz)) {
            continue;
          }
          if (
            blocks.some(
              (block) => Math.hypot(block.x - bx, block.z - bz) < pitch * 0.92,
            )
          ) {
            continue;
          }
          blocks.push({ x: bx, z: bz });
          if (prand(seed, 2) < 0.07) continue;
          const edge = Math.min(1, Math.hypot(lu, lv) / CENTRO_CORE_M);
          const split = prand(seed, 3);
          const lots: [number, number, number, number][] =
            split < 0.22
              ? [[0, 0, BLOCK_M, BLOCK_M]]
              : split < 0.6
                ? prand(seed, 4) < 0.5
                  ? [
                      [-BLOCK_M / 4, 0, BLOCK_M / 2, BLOCK_M],
                      [BLOCK_M / 4, 0, BLOCK_M / 2, BLOCK_M],
                    ]
                  : [
                      [0, -BLOCK_M / 4, BLOCK_M, BLOCK_M / 2],
                      [0, BLOCK_M / 4, BLOCK_M, BLOCK_M / 2],
                    ]
                : [
                    [-BLOCK_M / 4, -BLOCK_M / 4, BLOCK_M / 2, BLOCK_M / 2],
                    [BLOCK_M / 4, -BLOCK_M / 4, BLOCK_M / 2, BLOCK_M / 2],
                    [-BLOCK_M / 4, BLOCK_M / 4, BLOCK_M / 2, BLOCK_M / 2],
                    [BLOCK_M / 4, BLOCK_M / 4, BLOCK_M / 2, BLOCK_M / 2],
                  ];
          for (const [lx, lz, lw, ld] of lots) {
            lot++;
            addBuilding(
              bx + lx * cos - lz * sin,
              bz + lx * sin + lz * cos,
              lw - LOT_GAP_M,
              ld - LOT_GAP_M,
              cluster.rot,
              edge,
              lw * ld >= (BLOCK_M * BLOCK_M) / 2,
              lot,
            );
          }
        }
      }
    });
  };

  // First pass measures every lot; then the "new" buildings are drawn in a
  // fixed pseudo-random order until their floor area reaches the study's
  // increase over the rest. Adjust the new buildings' height slightly to
  // avoid overshooting by a whole lot. This calibrates the schematic volume,
  // not individual buildings or the actual 5.29 million square metres.
  // Second pass emits the geometry.
  layOut();
  const total = plans.reduce((sum, plan) => sum + plan.area, 0);
  const targetNew = (total * NEW_FLOOR_AREA_RATIO) / (1 + NEW_FLOOR_AREA_RATIO);
  let added = 0;
  for (const plan of plans
    .filter((candidate) => candidate.canBeNew)
    .sort((a, b) => prand(a.k, 13) - prand(b.k, 13))) {
    if (added >= targetNew) break;
    newLots.add(plan.k);
    added += plan.area;
  }
  if (added > 0)
    newHeightScale = ((total - added) * NEW_FLOOR_AREA_RATIO) / added;
  planning = false;
  layOut();

  const toGeometry = (builder: GeoBuilder) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(builder.pos, 3),
    );
    geometry.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute(builder.nor, 3),
    );
    geometry.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute(builder.uv, 2),
    );
    geometry.setAttribute(
      "aStage",
      new THREE.Float32BufferAttribute(builder.stage, 1),
    );
    geometry.setAttribute(
      "aDelay",
      new THREE.Float32BufferAttribute(builder.delay, 1),
    );
    geometry.setAttribute(
      "aTint",
      new THREE.Float32BufferAttribute(builder.tint, 1),
    );
    return geometry;
  };
  const addMesh = (builder: GeoBuilder, material: THREE.Material) => {
    if (!builder.pos.length) return;
    const mesh = new THREE.Mesh(toGeometry(builder), material);
    mesh.frustumCulled = false;
    scene.add(mesh);
  };
  wallBuilders.forEach((builder, index) => {
    const facade = FACADES[index];
    addMesh(
      builder,
      growMaterial({ map: facadeTexture(facade.kind, facade.wall, index) }),
    );
  });
  addMesh(roofBuilder, growMaterial({ color: 0xb4b2ac }));
  addMesh(tileRoofBuilder, growMaterial({ color: 0xb07a5e }));
  addMesh(detailBuilder, growMaterial({ color: 0xd8d8d4 }));

  // One loop drives both uniforms. uAppear walks towards 0 or 1 (rise on
  // entry, sink on exit), so leaving and coming back mid-way continues from
  // where it was instead of replaying from the ground. uScroll eases towards
  // the scroll position at a frame-rate independent pace.
  let appearTarget = 0;
  let scrollTarget = 0;
  let raf = 0;
  let last = 0;
  const tick = (now: number) => {
    const dt = last ? Math.min(100, now - last) : 16;
    last = now;
    if (uAppear.value !== appearTarget) {
      uAppear.value =
        appearTarget > uAppear.value
          ? Math.min(appearTarget, uAppear.value + dt / BUILDINGS_APPEAR_MS)
          : Math.max(appearTarget, uAppear.value - dt / BUILDINGS_HIDE_MS);
    }
    if (uScroll.value !== scrollTarget) {
      const next =
        uScroll.value +
        (scrollTarget - uScroll.value) * damp(dt, BUILDINGS_SCROLL_TAU_MS);
      uScroll.value =
        Math.abs(scrollTarget - next) < 0.001 ? scrollTarget : next;
    }
    map.triggerRepaint();
    if (uAppear.value !== appearTarget || uScroll.value !== scrollTarget) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = 0;
      last = 0;
    }
  };
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  return {
    id: BUILDINGS_LAYER_ID,
    type: "custom",
    renderingMode: "3d",
    setVisible(next: boolean) {
      appearTarget = next ? 1 : 0;
      wake();
    },
    setProgress(progress: number) {
      scrollTarget = progress;
      wake();
    },
    onRemove() {
      cancelAnimationFrame(raf);
    },
    onAdd(_map, gl) {
      scene.add(new THREE.HemisphereLight(0xf4f7fb, 0x9aa0a8, 1.7));
      const sun = new THREE.DirectionalLight(0xfff3e2, 2.2);
      sun.position.set(-0.6, 1, 0.45);
      scene.add(sun);
      const fill = new THREE.DirectionalLight(0xdfe8f5, 0.5);
      fill.position.set(0.7, 0.4, -0.6);
      scene.add(fill);
      renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl,
        antialias: true,
      });
      renderer.autoClear = false;
    },
    render(_gl, matrix) {
      if (!renderer || uAppear.value <= 0) return;
      const projection = new THREE.Matrix4().fromArray(matrix);
      camera.projectionMatrix = projection.multiply(local);
      renderer.resetState();
      renderer.render(scene, camera);
    },
  };
}
