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

const linha6Ids = [
  "bem_estar_linha6",
  "bem_estar_adensamento",
  "densidade_empregos_zona_od",
  "densidade_trabalhadores_zona_od",
  "preco_itbi_zona_od",
  "salarios_zona_od",
];

test("Linha 6 layers have matching Mapbox sources and paint", () => {
  for (const id of linha6Ids) {
    const layer = cityLayersConfig["São Paulo"].find((item) => item.id === id);
    assert.equal(layer?.tilesetId, "observatorio-nacional.linha6-adensamento");
    assert.equal(layer?.sourceLayer, id);
    assert.equal(layer?.hasCustomStyle, true);
    assert.equal(layer?.catalogItemId, undefined);
    assert.equal(layerStyles[id]?.["source-layer"], id);
    assert.ok(layerStyles[id]?.paint["fill-color"]);
  }
});

test("only the six final layers read the Linha 6 tileset", () => {
  const ids = cityLayersConfig["São Paulo"]
    .filter(
      (item) => item.tilesetId === "observatorio-nacional.linha6-adensamento",
    )
    .map((item) => item.id);
  assert.deepEqual(ids, linha6Ids);
  for (const old of [
    "linha6_ou_adensamento",
    "amenidades_zona_od",
    "acessibilidade_empregos",
    "postos_trabalho_zona",
  ]) {
    assert.equal(layerStyles[old], undefined);
  }
});
