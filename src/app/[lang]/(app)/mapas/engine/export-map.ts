import type mapboxgl from "mapbox-gl";
import {
  coverCrop,
  exportFrame,
  isPortraitFrame,
  splitComposite,
  swipeComposite,
  wrapLines,
} from "../lib/export-layout";

export interface ExportLegendGroup {
  name: string;
  entries: { color: string; text: string }[];
}

export interface ExportScene {
  bitmap: HTMLCanvasElement;
  cssWidth: number;
  cssHeight: number;
  /** Elemento com os tokens claros do mapa, para o canvas não usar cinza fixo. */
  themeRoot: HTMLElement;
  title: string;
  subtitle: string;
  footer: string;
  showLogo: boolean;
  legends: ExportLegendGroup[];
}

const LOGO_SRC = "/portal_cidados_icon.png";
const RENDER_TIMEOUT = 5000;

export const MAPBOX_ATTRIBUTION_FALLBACK = "© Mapbox © OpenStreetMap";

/** Texto do controle de atribuição, mesmo com o canto escondido no CSS. */
export function readMapAttribution(
  maps: Array<mapboxgl.Map | null | undefined>,
): string {
  const parts: string[] = [];
  for (const map of maps) {
    const text = map
      ?.getContainer()
      .querySelector(".mapboxgl-ctrl-attrib-inner")
      ?.textContent?.replace(/improve this map/gi, "")
      .replace(/melhorar este mapa/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (text) parts.push(text);
  }
  return [...new Set(parts)].join(" · ") || MAPBOX_ATTRIBUTION_FALLBACK;
}

function cssFamily(value: string): string {
  const first = value
    .split(",")[0]
    ?.trim()
    .replace(/^["']|["']$/g, "");
  if (!first) return "sans-serif";
  return /\s/.test(first) ? `"${first}"` : first;
}

/**
 * `next/font` publica o nome real em `--font-inter` / `--font-gt-ultra`.
 * Usar "Inter" ou "gtUltra" no canvas cai na fonte genérica.
 */
async function loadFamilies(): Promise<{ sans: string; serif: string }> {
  const style = getComputedStyle(document.body);
  const sans = cssFamily(style.getPropertyValue("--font-inter"));
  const serif = cssFamily(style.getPropertyValue("--font-gt-ultra"));
  await Promise.all([
    document.fonts.load(`400 22px ${serif}`),
    document.fonts.load(`400 15px ${sans}`),
    document.fonts.load(`600 13px ${sans}`),
    document.fonts.load(`400 12px ${sans}`),
  ]);
  return { sans, serif };
}

function tokenColor(
  scope: HTMLElement,
  name: string,
  fallback: string,
): string {
  const probe = document.createElement("span");
  probe.style.color = `var(${name})`;
  scope.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value && value !== "rgba(0, 0, 0, 0)" ? value : fallback;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function waitForIdle(map: mapboxgl.Map): Promise<void> {
  if (
    map.loaded() &&
    map.isStyleLoaded() &&
    map.areTilesLoaded() &&
    !map.isMoving()
  ) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    map.once("idle", () => resolve());
  });
}

/**
 * Copia o canvas do WebGL dentro do evento `render`. Sem
 * `preserveDrawingBuffer`, o buffer só é legível nesse instante.
 */
function grabCanvas(map: mapboxgl.Map): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(
      () => reject(new Error("render")),
      RENDER_TIMEOUT,
    );
    map.once("render", () => {
      window.clearTimeout(timer);
      try {
        const source = map.getCanvas();
        const copy = document.createElement("canvas");
        copy.width = source.width;
        copy.height = source.height;
        const context = copy.getContext("2d");
        if (!context) throw new Error("2d");
        context.drawImage(source, 0, 0);
        resolve(copy);
      } catch (error) {
        reject(error);
      }
    });
    map.triggerRepaint();
  });
}

async function captureMap(map: mapboxgl.Map): Promise<HTMLCanvasElement> {
  await waitForIdle(map);
  return grabCanvas(map);
}

function readSwipeRatio(
  stage: HTMLElement,
  orientation: "vertical" | "horizontal",
): number {
  const swiper = stage.querySelector<HTMLElement>(
    orientation === "horizontal"
      ? ".compare-swiper-horizontal"
      : ".compare-swiper-vertical",
  );
  const stageBox = stage.getBoundingClientRect();
  if (!swiper || stageBox.width === 0 || stageBox.height === 0) return 0.5;
  const box = swiper.getBoundingClientRect();
  const ratio =
    orientation === "horizontal"
      ? (box.top + box.height / 2 - stageBox.top) / stageBox.height
      : (box.left + box.width / 2 - stageBox.left) / stageBox.width;
  if (Number.isNaN(ratio)) return 0.5;
  return Math.min(1, Math.max(0, ratio));
}

function drawSlice(
  context: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  slice: {
    source: { x: number; y: number; width: number; height: number };
    dest: { x: number; y: number; width: number; height: number };
  },
  frameWidth: number,
  frameHeight: number,
) {
  if (slice.dest.width <= 0 || slice.dest.height <= 0 || source.width === 0) {
    return;
  }
  const sx = (slice.source.x / frameWidth) * source.width;
  const sy = (slice.source.y / frameHeight) * source.height;
  const sw = (slice.source.width / frameWidth) * source.width;
  const sh = (slice.source.height / frameHeight) * source.height;
  if (sw <= 0 || sh <= 0) return;
  context.drawImage(
    source,
    sx,
    sy,
    sw,
    sh,
    slice.dest.x,
    slice.dest.y,
    slice.dest.width,
    slice.dest.height,
  );
}

export async function captureMapBitmap(options: {
  primary: mapboxgl.Map;
  secondary: mapboxgl.Map | null;
  stage: HTMLElement;
  mode: "single" | "swipe" | "split";
  orientation: "vertical" | "horizontal";
}): Promise<HTMLCanvasElement> {
  if (options.mode === "single" || !options.secondary) {
    return captureMap(options.primary);
  }
  const [before, after] = await Promise.all([
    captureMap(options.primary),
    captureMap(options.secondary),
  ]);
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.round(options.stage.clientWidth * dpr));
  const height = Math.max(1, Math.round(options.stage.clientHeight * dpr));
  const frame = document.createElement("canvas");
  frame.width = width;
  frame.height = height;
  const context = frame.getContext("2d");
  if (!context) throw new Error("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);

  if (options.mode === "split") {
    const panes = splitComposite(width, height, options.orientation);
    context.drawImage(
      before,
      0,
      0,
      before.width,
      before.height,
      panes.before.x,
      panes.before.y,
      panes.before.width,
      panes.before.height,
    );
    context.drawImage(
      after,
      0,
      0,
      after.width,
      after.height,
      panes.after.x,
      panes.after.y,
      panes.after.width,
      panes.after.height,
    );
    context.fillStyle = "#ffffff";
    context.fillRect(
      panes.divider.x,
      panes.divider.y,
      panes.divider.width,
      panes.divider.height,
    );
    return frame;
  }

  const ratio = readSwipeRatio(options.stage, options.orientation);
  const slices = swipeComposite(width, height, ratio, options.orientation);
  drawSlice(context, before, slices.before, width, height);
  drawSlice(context, after, slices.after, width, height);
  context.fillStyle = "#ffffff";
  context.fillRect(
    slices.divider.x,
    slices.divider.y,
    slices.divider.width,
    slices.divider.height,
  );
  return frame;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: "png" | "jpeg",
): Promise<Blob> {
  const type = format === "png" ? "image/png" : "image/jpeg";
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("blob"))),
      type,
      0.92,
    );
  });
}

/**
 * Monta a folha: mapa em cover, card de título, card de legenda e rodapé
 * com a atribuição sempre presente.
 */
export async function renderExport(
  scene: ExportScene,
): Promise<HTMLCanvasElement> {
  const { sans, serif } = await loadFamilies();
  const ink = tokenColor(scene.themeRoot, "--foreground", "#171717");
  const muted = tokenColor(scene.themeRoot, "--muted-foreground", "#737373");
  const border = tokenColor(scene.themeRoot, "--border", "#e5e5e5");
  const paper = tokenColor(scene.themeRoot, "--background", "#ffffff");
  const logo = scene.showLogo ? await loadImage(LOGO_SRC) : null;

  const portrait = isPortraitFrame(scene.cssWidth, scene.cssHeight);
  const page = exportFrame(scene.bitmap.width, portrait);
  const pixelScale = scene.bitmap.width / Math.max(1, scene.cssWidth);
  const pad = 24 * pixelScale;
  const footerHeight = Math.round(56 * pixelScale);
  const mapHeight = Math.max(1, page.height - footerHeight);
  const canvas = document.createElement("canvas");
  canvas.width = page.width;
  canvas.height = page.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2d");

  context.fillStyle = paper;
  context.fillRect(0, 0, page.width, page.height);

  const crop = coverCrop(
    scene.bitmap.width,
    scene.bitmap.height,
    page.width,
    mapHeight,
  );
  context.drawImage(
    scene.bitmap,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    page.width,
    mapHeight,
  );

  const title = scene.title.trim();
  const subtitle = scene.subtitle.trim();
  if (title || subtitle) {
    const inner = 16 * pixelScale;
    const maxText = page.width * 0.6 - inner * 2;
    context.font = `400 ${22 * pixelScale}px ${serif}`;
    const titleLines = title
      ? wrapLines(title, maxText, (line) => context.measureText(line).width)
      : [];
    const titleWidth = Math.max(
      0,
      ...titleLines.map((line) => context.measureText(line).width),
    );
    context.font = `400 ${15 * pixelScale}px ${sans}`;
    const subtitleLines = subtitle
      ? wrapLines(subtitle, maxText, (line) => context.measureText(line).width)
      : [];
    const subtitleWidth = Math.max(
      0,
      ...subtitleLines.map((line) => context.measureText(line).width),
    );
    const gap = titleLines.length && subtitleLines.length ? 6 * pixelScale : 0;
    const boxWidth = Math.max(titleWidth, subtitleWidth) + inner * 2;
    const boxHeight =
      inner * 2 +
      titleLines.length * 28 * pixelScale +
      gap +
      subtitleLines.length * 22 * pixelScale;
    context.fillStyle = paper;
    context.beginPath();
    context.roundRect(pad, pad, boxWidth, boxHeight, 8 * pixelScale);
    context.fill();
    context.strokeStyle = border;
    context.lineWidth = Math.max(1, pixelScale);
    context.stroke();
    context.textBaseline = "top";
    let y = pad + inner;
    context.fillStyle = ink;
    context.font = `400 ${22 * pixelScale}px ${serif}`;
    for (const line of titleLines) {
      context.fillText(line, pad + inner, y);
      y += 28 * pixelScale;
    }
    y += gap;
    context.fillStyle = muted;
    context.font = `400 ${15 * pixelScale}px ${sans}`;
    for (const line of subtitleLines) {
      context.fillText(line, pad + inner, y);
      y += 22 * pixelScale;
    }
  }

  const groups = scene.legends.filter((group) => group.entries.length > 0);
  if (groups.length > 0) {
    const row = 20 * pixelScale;
    const swatch = 12 * pixelScale;
    const inner = 12 * pixelScale;
    let boxWidth = 0;
    let boxHeight = inner;
    for (const group of groups) {
      context.font = `600 ${13 * pixelScale}px ${sans}`;
      boxWidth = Math.max(boxWidth, context.measureText(group.name).width);
      boxHeight += row + 2 * pixelScale;
      context.font = `400 ${12 * pixelScale}px ${sans}`;
      for (const entry of group.entries) {
        boxWidth = Math.max(
          boxWidth,
          swatch + 8 * pixelScale + context.measureText(entry.text).width,
        );
        boxHeight += row;
      }
      boxHeight += 6 * pixelScale;
    }
    boxWidth += inner * 2;
    boxHeight += inner - 6 * pixelScale;
    const left = pad;
    const top = mapHeight - pad - boxHeight;
    context.fillStyle = paper;
    context.globalAlpha = 0.94;
    context.fillRect(left, top, boxWidth, boxHeight);
    context.globalAlpha = 1;
    context.strokeStyle = border;
    context.lineWidth = Math.max(1, pixelScale);
    context.strokeRect(left, top, boxWidth, boxHeight);
    context.textBaseline = "top";
    let cursor = top + inner;
    for (const group of groups) {
      context.fillStyle = ink;
      context.font = `600 ${13 * pixelScale}px ${sans}`;
      context.fillText(group.name, left + inner, cursor);
      cursor += row + 2 * pixelScale;
      context.font = `400 ${12 * pixelScale}px ${sans}`;
      for (const entry of group.entries) {
        context.fillStyle = entry.color;
        context.fillRect(left + inner, cursor + 2 * pixelScale, swatch, swatch);
        context.fillStyle = ink;
        context.fillText(
          entry.text,
          left + inner + swatch + 8 * pixelScale,
          cursor,
        );
        cursor += row;
      }
      cursor += 6 * pixelScale;
    }
  }

  const footerTop = mapHeight;
  context.fillStyle = paper;
  context.fillRect(0, footerTop, page.width, footerHeight);
  context.fillStyle = muted;
  context.font = `400 ${12 * pixelScale}px ${sans}`;
  context.textBaseline = "middle";
  const logoHeight = 26 * pixelScale;
  const logoWidth = logo ? (logo.width / logo.height) * logoHeight : 0;
  const textMax = page.width - pad * 2 - (logo ? logoWidth + pad : 0);
  context.save();
  context.beginPath();
  context.rect(pad, footerTop, Math.max(0, textMax), footerHeight);
  context.clip();
  context.fillText(scene.footer, pad, footerTop + footerHeight / 2);
  context.restore();
  if (logo) {
    context.drawImage(
      logo,
      page.width - pad - logoWidth,
      footerTop + (footerHeight - logoHeight) / 2,
      logoWidth,
      logoHeight,
    );
  }

  return canvas;
}
