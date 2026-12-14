// Gera as prévias dos mapas base (800×360, JPEG, sem rótulos) a partir dos
// estilos Mapbox de lib/base-maps.ts (importar TypeScript pede Node 22.18+).
//
//   node scripts/render-basemap-previews.mjs
//
// Usa o Chrome do sistema e o NEXT_PUBLIC_MAPBOX_TOKEN do .env.local ou do
// .env. Uma imagem por vez: o mapa e o software renderer não gostam de paralelo.

import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { BASE_MAP_STYLES } from "../src/app/[lang]/(app)/mapas/lib/base-maps.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = [".env.local", ".env"]
  .map((file) => join(root, file))
  .filter((file) => existsSync(file))
  .map((file) => readFileSync(file, "utf8"))
  .join("\n");
const token = env
  .match(/^NEXT_PUBLIC_MAPBOX_TOKEN=(.*)$/m)?.[1]
  ?.trim()
  .replace(/^["']|["']$/g, "");
if (!token) {
  throw new Error("NEXT_PUBLIC_MAPBOX_TOKEN ausente no .env.local e no .env");
}

const outDir = join(root, "public/basemaps");
mkdirSync(outDir, { recursive: true });

function pageHtml(style) {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.16.0/mapbox-gl.css" rel="stylesheet" />
  <style>
    html, body, #map { margin: 0; width: 800px; height: 360px; overflow: hidden; }
    .mapboxgl-ctrl-logo, .mapboxgl-ctrl-attrib, .mapboxgl-ctrl-bottom-right { display: none !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.16.0/mapbox-gl.js"></script>
  <script>
    mapboxgl.accessToken = ${JSON.stringify(token)};
    const map = new mapboxgl.Map({
      container: "map",
      style: ${JSON.stringify(style)},
      center: [-46.6388, -23.5505],
      zoom: 11,
      attributionControl: false,
      preserveDrawingBuffer: true,
      fadeDuration: 0,
    });
    const labelFlags = [
      "showPlaceLabels",
      "showRoadLabels",
      "showPointOfInterestLabels",
      "showTransitLabels",
      "showLandmarkIcons",
      "showLandmarkIconLabels",
    ];
    const hideLabels = () => {
      const style = map.getStyle();
      if (!style) return false;
      let changed = false;
      for (const imported of style.imports ?? []) {
        for (const flag of labelFlags) {
          try {
            if (map.getConfigProperty(imported.id, flag) === false) continue;
            map.setConfigProperty(imported.id, flag, false);
            changed = true;
          } catch {
            // Estilo clássico não tem essa chave.
          }
        }
      }
      for (const layer of style.layers ?? []) {
        if (layer.type !== "symbol") continue;
        if (map.getLayoutProperty(layer.id, "visibility") === "none") continue;
        map.setLayoutProperty(layer.id, "visibility", "none");
        changed = true;
      }
      return changed;
    };
    const painted = () => {
      const canvas = document.querySelector("#map canvas");
      if (!canvas || canvas.width < 10) return false;
      const sample = document.createElement("canvas");
      sample.width = 16;
      sample.height = 16;
      const context = sample.getContext("2d");
      context.drawImage(canvas, 0, 0, 16, 16);
      const data = context.getImageData(0, 0, 16, 16).data;
      let sum = 0;
      let sumSquares = 0;
      const count = data.length / 4;
      for (let index = 0; index < data.length; index += 4) {
        const luminance =
          0.2126 * data[index] +
          0.7152 * data[index + 1] +
          0.0722 * data[index + 2];
        sum += luminance;
        sumSquares += luminance * luminance;
      }
      const mean = sum / count;
      return sumSquares / count - mean * mean > 12;
    };
    const finish = () => {
      if (hideLabels()) {
        map.once("idle", finish);
        return;
      }
      if (painted()) window.__ready = true;
      else map.once("idle", finish);
    };
    map.on("error", (event) => {
      window.__mapError = event.error?.message ?? "map error";
    });
    map.on("idle", finish);
  </script>
</body>
</html>`;
}

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

try {
  for (const [id, style] of Object.entries(BASE_MAP_STYLES)) {
    // Página nova por estilo: o segundo WebGL na mesma página saía em branco.
    const page = await browser.newPage({
      viewport: { width: 800, height: 360 },
      deviceScaleFactor: 1,
    });
    try {
      await page.setContent(pageHtml(style), {
        waitUntil: "load",
        timeout: 60000,
      });
      await page.waitForFunction(() => window.__ready === true, null, {
        timeout: 60000,
      });
      await page.locator("#map").screenshot({
        path: join(outDir, `${id}.jpg`),
        type: "jpeg",
        quality: 80,
      });
      console.log(`public/basemaps/${id}.jpg`);
    } catch (error) {
      const message = await page
        .evaluate(() => window.__mapError ?? "")
        .catch(() => "");
      const detail = (message || error.message).replace(
        /access_token=[^&\s]+/g,
        "access_token=***",
      );
      throw new Error(`${id}: ${detail}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
