import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

function moduleUrl(path) {
  const source = readFileSync(path, "utf8");
  let javascript = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  javascript = javascript.replace(
    /from "(\.\.?\/[^"]+)"/g,
    (_, relative) => `from "${moduleUrl(new URL(`${relative}.ts`, path))}"`,
  );
  return `data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`;
}

const lib = new URL("../src/app/[lang]/(app)/mapas/lib/", import.meta.url);
const load = (file) => import(moduleUrl(new URL(file, lib)));
const { cityLayersConfig } = await load("city-layers.ts");
const { BASE_MAP_IDS, BASE_MAP_STYLES } = await load("base-maps.ts");
const { layerStyles } = await load("layer-styles.ts");
const { lightLayerStyles } = await load("layer-styles-light.ts");
const {
  getBasemapLayerStyle,
  createBasemapStyledLayer,
  getBasemapLayerLegend,
} = await load("basemap-layer-styles.ts");
const layers = Object.values(cityLayersConfig).flat();

// Keep every input, operator and numeric stop; only colors may differ.
function withoutColors(expression) {
  if (Array.isArray(expression)) return expression.map(withoutColors);
  return typeof expression === "string" && expression.startsWith("#")
    ? "COLOR"
    : expression;
}

test("each basemap selects its expected style set", () => {
  const layer = layers.find((layer) => layer.id === "densidade-hab-setor");
  assert.deepEqual(
    getBasemapLayerStyle(layer.sourceLayer, "light"),
    lightLayerStyles[layer.id],
  );
  for (const baseMap of ["dark", "satellite"]) {
    assert.deepEqual(
      getBasemapLayerStyle(layer.sourceLayer, baseMap),
      layerStyles[layer.sourceLayer],
    );
  }
});

test("every registered layer has a style and legend on every basemap", () => {
  for (const layer of layers) {
    for (const baseMap of BASE_MAP_IDS) {
      const style = getBasemapLayerStyle(layer.sourceLayer, baseMap);
      assert.ok(style, `${baseMap}: ${layer.id}`);
      assert.equal(style.type, layer.layerType);
      assert.equal(style["source-layer"], layer.sourceLayer);
      assert.ok(getBasemapLayerLegend(layer.id, baseMap)?.length);
    }
  }
});

test("both sets preserve every property, scale operator and class break", () => {
  for (const layer of layers) {
    const property = `${layer.layerType}-color`;
    const dark = getBasemapLayerStyle(layer.sourceLayer, "dark");
    const light = getBasemapLayerStyle(layer.sourceLayer, "light");
    assert.deepEqual(
      withoutColors(light.paint[property]),
      withoutColors(dark.paint[property]),
      layer.id,
    );
  }
});

test("Linha 6 zones keep high values visible on every basemap", () => {
  const luminance = (hex) =>
    [1, 3, 5]
      .map((start) => Number.parseInt(hex.slice(start, start + 2), 16))
      .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const zones = layers.filter(
    (layer) =>
      layer.tilesetId === "observatorio-nacional.linha6-adensamento" &&
      layer.layerType === "fill",
  );
  assert.equal(zones.length, 6);
  for (const layer of zones) {
    for (const baseMap of BASE_MAP_IDS) {
      const [, , scale] = getBasemapLayerStyle(layer.id, baseMap).paint[
        "fill-color"
      ];
      const ramp = scale
        .filter((v) => typeof v === "string" && v.startsWith("#"))
        .map(luminance);
      const ordered = [...ramp].sort((a, b) =>
        baseMap === "light" ? b - a : a - b,
      );
      assert.deepEqual(ramp, ordered, `${baseMap}: ${layer.id}`);
    }
  }
});

test("quantities use one blue hue on the light map", () => {
  // Matiz do azul (graus). O verde do YlGnBu, perto de 100 a 170, disputava
  // com os parques do mapa base.
  const hue = (hex) => {
    const [r, g, b] = [1, 3, 5].map((start) =>
      Number.parseInt(hex.slice(start, start + 2), 16),
    );
    const max = Math.max(r, g, b);
    const range = max - Math.min(r, g, b);
    if (max === r) return (60 * ((g - b) / range) + 360) % 360;
    if (max === g) return 60 * ((b - r) / range) + 120;
    return 60 * ((r - g) / range) + 240;
  };
  const quantities = layers.filter((layer) =>
    /^(densidade|verticalizacao|raster|bem_estar|preco|salarios|faixa-azul)/.test(
      layer.id,
    ),
  );
  assert.ok(quantities.length > 10);
  for (const layer of quantities) {
    for (const { color } of getBasemapLayerLegend(layer.id, "light")) {
      if (color.toUpperCase() === "#BDBDBD") continue; // sem dado
      assert.ok(
        hue(color) > 195 && hue(color) < 225,
        `${layer.id}: ${color} (${hue(color)}°)`,
      );
    }
  }
});

test("legend ranges follow the page language", () => {
  const values = (lang) =>
    getBasemapLayerLegend("preco_itbi_zona_od", "light", lang).map(
      (item) => item.value,
    );
  assert.deepEqual(values("pt").slice(0, 3), [
    "< 3.500",
    "3.500 a 4.000",
    "4.000 a 4.500",
  ]);
  assert.deepEqual(values("en").slice(0, 3), [
    "< 3,500",
    "3,500 to 4,000",
    "4,000 to 4,500",
  ]);
  assert.equal(
    getBasemapLayerLegend("bem_estar_linha6", "dark", "en")[1].value,
    "0.3 to 0.4",
  );
});

test("the light handoff matches by id, including aliases of the source layer", () => {
  for (const style of Object.values(lightLayerStyles)) {
    const layer = layers.find((layer) => layer.id === style.id);
    assert.ok(layer, style.id);
    assert.equal(lightLayerStyles[layer.id].id, layer.id);
    assert.deepEqual(
      getBasemapLayerStyle(layer.id, "light"),
      getBasemapLayerStyle(layer.sourceLayer, "light"),
    );
  }
});

test("the map layer uses the same paint as its legend after a basemap switch", () => {
  for (const layer of layers) {
    for (const baseMap of BASE_MAP_IDS) {
      const style = createBasemapStyledLayer(
        layer.id,
        layer.sourceLayer,
        layer.tilesetId,
        BASE_MAP_STYLES[baseMap],
      );
      assert.equal(style.id, layer.id);
      assert.equal(style.source, layer.id);
      assert.equal(style["source-layer"], layer.sourceLayer);
      assert.deepEqual(
        style.paint,
        getBasemapLayerStyle(layer.id, baseMap).paint,
      );
    }
  }
});

test("a layer without a light handoff keeps its existing style", () => {
  layerStyles.future_source = {
    id: "future-layer",
    type: "line",
    source: "composite",
    "source-layer": "future_source",
    paint: { "line-color": "#123456" },
  };
  try {
    for (const baseMap of BASE_MAP_IDS) {
      assert.deepEqual(
        getBasemapLayerStyle("future_source", baseMap),
        layerStyles.future_source,
      );
    }
  } finally {
    delete layerStyles.future_source;
  }
  assert.equal(getBasemapLayerStyle("unknown", "light"), null);
});

test("controllers rebuild all active layers on repeated style loads, preserving opacity", () => {
  class FakeMap {
    layers = new Map();
    sources = new Map();
    on(event, handler) {
      if (event === "style.load") this.styleLoaded = handler;
    }
    setStyle() {
      this.layers.clear();
      this.sources.clear();
    }
    getSource(id) {
      return this.sources.get(id);
    }
    addSource(id, source) {
      this.sources.set(id, source);
    }
    getLayer(id) {
      return this.layers.get(id);
    }
    addLayer(layer) {
      this.layers.set(layer.id, structuredClone(layer));
    }
    setPaintProperty(id, property, value) {
      this.layers.get(id).paint[property] = value;
    }
    moveLayer() {}
    remove() {}
  }
  const exports = {};
  const source = readFileSync(
    new URL("../engine/map-controller.ts", lib),
    "utf8",
  );
  const javascript = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  runInNewContext(javascript, {
    exports,
    require: (name) => {
      if (name === "mapbox-gl") return { default: { Map: FakeMap } };
      if (name.endsWith("/basemap-layer-styles"))
        return { createBasemapStyledLayer };
      if (name.endsWith("/hover-outline"))
        return { getHoverOutlineLayerId: (id) => `${id}__hover-outline` };
      if (name === "./hover")
        return { HoverPopup: class {}, attachHover: () => () => {} };
      throw new Error(`Unexpected import: ${name}`);
    },
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
    console,
  });
  // Both controllers used by compare view follow the same transitions.
  for (let side = 0; side < 2; side++) {
    const controller = new exports.GeoMapController({
      container: {},
      style: BASE_MAP_STYLES.light,
      camera: { center: [0, 0], zoom: 10, bearing: 0, pitch: 0 },
      terrain: false,
      onLayerError: assert.fail,
      onMapError: assert.fail,
    });
    controller.setLayers(layers.map((layer) => ({ ...layer, opacity: 53 })));
    for (const baseMap of ["light", "dark", "satellite", "light", "dark"]) {
      controller.setStyle(BASE_MAP_STYLES[baseMap]);
      controller.map.styleLoaded();
      assert.equal(controller.map.layers.size, layers.length);
      for (const layer of layers) {
        const paint = controller.map.getLayer(layer.id).paint;
        const expected = getBasemapLayerStyle(layer.id, baseMap).paint;
        assert.deepEqual(
          paint[`${layer.layerType}-color`],
          expected[`${layer.layerType}-color`],
        );
        assert.equal(paint[`${layer.layerType}-opacity`], 0.53);
      }
    }
    controller.destroy();
  }
});
