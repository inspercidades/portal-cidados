import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

async function loadTypescript(path) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const javascript = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext },
  }).outputText;
  return import(
    `data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`
  );
}

const MAP_DIR =
  "../src/app/[lang]/(app)/historias/(stories)/habitacao/components/map";
const { chaikin, createRoute } = await loadTypescript(
  `${MAP_DIR}/rail-path.ts`,
);
const { activeIndexAt, angleDelta, damp, heightTiming, hexToRgb, litAmount } =
  await loadTypescript(`${MAP_DIR}/motion.ts`);

// The line the story uses (map-config.ts → LINHA6), São Joaquim → Brasilândia.
const linha6 = JSON.parse(
  readFileSync(
    new URL(
      "../src/app/[lang]/(app)/historias/(stories)/habitacao/data/estudo/linha6.json",
      import.meta.url,
    ),
  ),
);
const LINHA6_ROUTE = linha6.tracado;

const route = createRoute(LINHA6_ROUTE, 1);
const near = (actual, expected, tolerance, message) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message}: expected ${expected} ± ${tolerance}, got ${actual}`,
  );

test("chaikin smoothing keeps both ends of the line", () => {
  const smooth = chaikin(LINHA6_ROUTE, 2);
  assert.deepEqual(smooth[0], LINHA6_ROUTE[0]);
  assert.deepEqual(smooth.at(-1), LINHA6_ROUTE.at(-1));
  assert.ok(smooth.length > LINHA6_ROUTE.length);
});

test("the route starts at São Joaquim and ends at Brasilândia", () => {
  const [startLng, startLat] = route.pointAt(0);
  const [endLng, endLat] = route.pointAt(1);
  near(startLng, LINHA6_ROUTE[0][0], 1e-9, "start lng");
  near(startLat, LINHA6_ROUTE[0][1], 1e-9, "start lat");
  near(endLng, LINHA6_ROUTE.at(-1)[0], 1e-9, "end lng");
  near(endLat, LINHA6_ROUTE.at(-1)[1], 1e-9, "end lat");
  // Smoothing only trims corners off the GeoSampa line.
  near(route.lengthKm, linha6.comprimentoEntreTerminaisKm, 0.1, "length");
  assert.deepEqual(route.pointAt(-1), route.pointAt(0));
  assert.deepEqual(route.pointAt(2), route.pointAt(1));
});

test("progress maps to evenly spaced distance along the line", () => {
  const start = route.pointAt(0);
  let previous = -1;
  for (let i = 0; i <= 20; i++) {
    const along = route.project(route.pointAt(i / 20)).along;
    assert.ok(along > previous, "train never moves backwards");
    previous = along;
  }
  // Half the progress is half the length, not half the stops.
  const half = route.pointAt(0.5);
  const kx = 111.32 * Math.cos((-23.51 * Math.PI) / 180);
  const straight = Math.hypot(
    (half[0] - start[0]) * kx,
    (half[1] - start[1]) * 110.574,
  );
  assert.ok(straight <= route.lengthKm / 2 + 1e-9);
});

test("a zone lights up exactly where the train is (shared math)", () => {
  for (const p of [0, 0.1, 0.25, 0.33, 0.5, 0.71, 0.9, 1]) {
    const { along, distanceKm } = route.project(route.pointAt(p));
    near(along, p, 1e-6, `projection of the train at ${p}`);
    near(distanceKm, 0, 1e-9, "distance on the line");
  }
});

test("projecting a point beside the line keeps its position along it", () => {
  const p = 0.4;
  const [lng, lat] = route.pointAt(p);
  const [east, north] = route.directionAt(p);
  // Step 1 km to the left of the direction of travel.
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180);
  const side = [lng + -north / kx, lat + east / 110.574];
  const { along, distanceKm } = route.project(side);
  near(along, p, 0.01, "along");
  near(distanceKm, 1, 0.02, "distance");
});

test("heading is a unit vector that turns without jumps", () => {
  let previous = null;
  let north = 0;
  for (let i = 0; i <= 200; i++) {
    const direction = route.directionAt(i / 200);
    near(Math.hypot(...direction), 1, 1e-9, "unit length");
    north += direction[1];
    const angle = (Math.atan2(direction[1], direction[0]) * 180) / Math.PI;
    if (previous !== null) {
      // 200 steps over ~13 km: about 67 m each.
      assert.ok(
        Math.abs(angleDelta(previous, angle)) < 15,
        `heading turns smoothly (step ${i})`,
      );
    }
    previous = angle;
  }
  assert.ok(north > 0, "São Joaquim → Brasilândia heads north overall");
});

test("the active card depends only on the scroll position", () => {
  const tops = [1000, 2000, 3000, 4000];
  assert.equal(activeIndexAt(tops, 0), 0, "before the first card");
  assert.equal(activeIndexAt(tops, 1000), 0);
  assert.equal(activeIndexAt(tops, 1999), 0);
  assert.equal(activeIndexAt(tops, 2000), 1);
  assert.equal(
    activeIndexAt(tops, 3500),
    2,
    "inside a gap keeps the last card",
  );
  assert.equal(activeIndexAt(tops, 99999), 3, "after the last card");
  // Jumping straight to the top or the bottom lands on the same answer as
  // scrolling there step by step.
  assert.equal(activeIndexAt(tops, 0), activeIndexAt(tops, -500));
  assert.equal(activeIndexAt([1000, Infinity], 5000), 0, "missing nodes");
});

test("zones light up behind the train and switch off when it backs up", () => {
  const ramp = 0.15;
  assert.equal(litAmount(2, 1, ramp), 0, "outside the corridor never lights");
  assert.equal(litAmount(0, 0, ramp), 1, "zones at the start are lit at p = 0");
  assert.equal(litAmount(0.5, 0.5 - ramp, ramp), 0, "nose not there yet");
  assert.equal(litAmount(0.5, 0.5, ramp), 1, "centre passed");
  const mid = litAmount(0.5, 0.5 - ramp / 2, ramp);
  assert.ok(mid > 0 && mid < 1, "partially lit while the train crosses it");
  let previous = 0;
  for (let p = 0; p <= 1; p += 0.01) {
    const value = litAmount(0.6, p, ramp);
    assert.ok(value >= previous, "monotonic in progress");
    previous = value;
  }
});

test("columns collapse fast and rise late", () => {
  const timings = {
    grow: { delay: 350, duration: 2000 },
    shrink: { delay: 0, duration: 1300 },
    same: { delay: 0, duration: 2200 },
  };
  assert.equal(heightTiming(1500, 30, timings), timings.shrink);
  assert.equal(heightTiming(30, 1500, timings), timings.grow);
  assert.equal(heightTiming(1000, 1010, timings), timings.same);
});

test("helpers", () => {
  assert.deepEqual(hexToRgb("#01497c"), [1, 73, 124]);
  assert.deepEqual(hexToRgb("#fff"), [255, 255, 255]);
  assert.equal(angleDelta(350, 10), 20);
  assert.equal(angleDelta(10, 350), -20);
  assert.equal(angleDelta(-15, 35), 50);
  // Two 8 ms steps smooth exactly as much as one 16 ms step.
  const half = damp(8, 130);
  near(1 - (1 - half) ** 2, damp(16, 130), 1e-12, "frame-rate independent");
});
