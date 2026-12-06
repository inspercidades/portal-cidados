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

const { cityLayersConfig } = await loadTypescript(
  "../src/app/[lang]/(app)/mapas/lib/city-layers.ts",
);
const { layerStyles } = await loadTypescript(
  "../src/app/[lang]/(app)/mapas/lib/layer-styles.ts",
);

test("Linha 6 layers have matching Mapbox sources and paint", () => {
  const ids = [
    "linha6_ou_adensamento",
    "amenidades_zona_od",
    "acessibilidade_empregos",
    "postos_trabalho_zona",
  ];
  for (const id of ids) {
    const layer = cityLayersConfig["São Paulo"].find((item) => item.id === id);
    assert.equal(layer?.tilesetId, "observatorio-nacional.linha6-adensamento");
    assert.equal(layer?.sourceLayer, id);
    assert.equal(layer?.hasCustomStyle, true);
    assert.equal(layer?.catalogItemId, undefined);
    assert.equal(layerStyles[id]?.["source-layer"], id);
    assert.ok(layerStyles[id]?.paint["fill-color"]);
  }
});
