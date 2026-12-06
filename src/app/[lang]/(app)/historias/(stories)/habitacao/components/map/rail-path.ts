/**
 * Route math shared by the train, the camera and the zone timing, so the
 * three always agree on where "progress p" is. Kept free of imports so it
 * can be unit tested in Node.
 */

export type LngLat = [number, number];

export type RouteProjection = {
  /** Fraction along the route of the closest point: 0 at the first stop, 1 at the last. */
  along: number;
  /** Distance from the point to the route, in km. */
  distanceKm: number;
};

export type Route = {
  lengthKm: number;
  pointAt: (progress: number) => LngLat;
  /** Unit vector of travel at `progress`, as [east, north]. */
  directionAt: (progress: number) => [number, number];
  project: (point: LngLat) => RouteProjection;
};

const KM_PER_DEG_LAT = 110.574;
const KM_PER_DEG_LNG = 111.32;
/** Half-width of the window used to average the heading, in km. */
const HEADING_WINDOW_KM = 0.25;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/** Chaikin corner cutting. Keeps both endpoints so the route still starts and ends at the stops. */
export function chaikin(
  points: readonly LngLat[],
  iterations: number,
): LngLat[] {
  let current = points.map(([x, y]) => [x, y] as LngLat);
  for (let pass = 0; pass < iterations && current.length >= 3; pass++) {
    const next: LngLat[] = [current[0]];
    for (let i = 0; i < current.length - 1; i++) {
      const [ax, ay] = current[i];
      const [bx, by] = current[i + 1];
      if (i > 0) next.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25]);
      if (i < current.length - 2) {
        next.push([ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
      }
    }
    next.push(current[current.length - 1]);
    current = next;
  }
  return current;
}

export function createRoute(stops: readonly LngLat[], smoothing = 2): Route {
  if (stops.length < 2) throw new Error("A route needs at least two stops");
  const lat0 = stops.reduce((sum, [, lat]) => sum + lat, 0) / stops.length;
  const kx = KM_PER_DEG_LNG * Math.cos((lat0 * Math.PI) / 180);
  const ky = KM_PER_DEG_LAT;

  const path = chaikin(stops, smoothing);
  const xs = path.map(([lng]) => lng * kx);
  const ys = path.map(([, lat]) => lat * ky);
  const cumulative = [0];
  for (let i = 1; i < path.length; i++) {
    cumulative.push(
      cumulative[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]),
    );
  }
  const total = cumulative[cumulative.length - 1] || 1;

  /** Segment index i and local t so that distance lies between path[i] and path[i + 1]. */
  const locate = (distance: number) => {
    const d = Math.max(0, Math.min(total, distance));
    let lo = 0;
    let hi = path.length - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cumulative[mid] <= d) lo = mid;
      else hi = mid - 1;
    }
    const span = cumulative[lo + 1] - cumulative[lo] || 1;
    return { i: lo, t: Math.max(0, Math.min(1, (d - cumulative[lo]) / span)) };
  };

  const xyAt = (distance: number): [number, number] => {
    const { i, t } = locate(distance);
    return [xs[i] + (xs[i + 1] - xs[i]) * t, ys[i] + (ys[i + 1] - ys[i]) * t];
  };

  return {
    lengthKm: total,
    pointAt(progress) {
      const [x, y] = xyAt(clamp01(progress) * total);
      return [x / kx, y / ky];
    },
    directionAt(progress) {
      const d = clamp01(progress) * total;
      const window = Math.min(HEADING_WINDOW_KM, total / 2);
      const [ax, ay] = xyAt(Math.max(0, d - window));
      const [bx, by] = xyAt(Math.min(total, d + window));
      const length = Math.hypot(bx - ax, by - ay) || 1;
      return [(bx - ax) / length, (by - ay) / length];
    },
    project([lng, lat]) {
      const px = lng * kx;
      const py = lat * ky;
      let best = Infinity;
      let along = 0;
      for (let i = 0; i < path.length - 1; i++) {
        const dx = xs[i + 1] - xs[i];
        const dy = ys[i + 1] - ys[i];
        const lengthSq = dx * dx + dy * dy || 1;
        const t = Math.max(
          0,
          Math.min(1, ((px - xs[i]) * dx + (py - ys[i]) * dy) / lengthSq),
        );
        const distance = Math.hypot(xs[i] + dx * t - px, ys[i] + dy * t - py);
        if (distance < best) {
          best = distance;
          along = (cumulative[i] + Math.sqrt(lengthSq) * t) / total;
        }
      }
      return { along, distanceKm: best };
    },
  };
}
