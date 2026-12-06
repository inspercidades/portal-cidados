/**
 * Small pure helpers for the scroll-driven map. No imports, so they can be
 * unit tested in Node.
 */

export type Rgb = [number, number, number];

export type Timing = { delay: number; duration: number };

export const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

export function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

export function smoothstep(edge0: number, edge1: number, x: number) {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Frame-rate independent smoothing factor for a time constant `tauMs`. */
export function damp(dtMs: number, tauMs: number) {
  return tauMs <= 0 ? 1 : 1 - Math.exp(-dtMs / tauMs);
}

/**
 * Index of the last card whose top edge has crossed the probe line (usually
 * the middle of the viewport). Before the first card it stays at 0, so the
 * result depends only on the scroll position and never on the order in
 * which scroll callbacks fired.
 */
export function activeIndexAt(tops: readonly number[], probe: number) {
  let active = 0;
  for (let i = 0; i < tops.length; i++) {
    if (tops[i] <= probe) active = i;
    else break;
  }
  return active;
}

/**
 * How lit a zone is when the train is at `progress`. The zone starts lighting
 * when the train's nose reaches it (`ramp` ahead of the centre) and is fully
 * lit once the centre of the train passes it. Zones with `along > 1` sit
 * outside the corridor and never light.
 */
export function litAmount(along: number, progress: number, ramp: number) {
  if (along > 1) return 0;
  return smoothstep(along - ramp, along, progress);
}

export function hexToRgb(hex: string): Rgb {
  const value = hex.replace("#", "");
  const full =
    value.length === 3
      ? value
          .split("")
          .map((char) => char + char)
          .join("")
      : value;
  const int = Number.parseInt(full, 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

/**
 * Columns that collapse should finish before the camera settles. Columns that
 * rise should wait for the camera to start pulling back, otherwise they shoot
 * up in front of a camera that is still close to the ground.
 */
export function heightTiming(
  fromMean: number,
  toMean: number,
  timings: { grow: Timing; shrink: Timing; same: Timing },
): Timing {
  if (toMean > fromMean * 1.05) return timings.grow;
  if (toMean < fromMean * 0.95) return timings.shrink;
  return timings.same;
}

/** Shortest signed difference between two angles in degrees. */
export function angleDelta(from: number, to: number) {
  return ((((to - from) % 360) + 540) % 360) - 180;
}
