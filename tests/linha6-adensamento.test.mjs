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
const { THEME_ORDER } = await loadTypescript(
  "../src/app/[lang]/(app)/mapas/lib/layer-groups.ts",
);

const TILESET = "observatorio-nacional.linha6-adensamento";

const zoneIds = [
  "bem_estar_linha6",
  "bem_estar_adensamento",
  "densidade_empregos_zona_od",
  "densidade_trabalhadores_zona_od",
  "preco_itbi_zona_od",
  "salarios_zona_od",
];
const linha6Ids = [...zoneIds, "linha6_tracado"];

const layerById = (id) =>
  cityLayersConfig["São Paulo"].find((item) => item.id === id);

test("Linha 6 zone layers have matching Mapbox sources and paint", () => {
  for (const id of zoneIds) {
    const layer = layerById(id);
    assert.equal(layer?.tilesetId, TILESET);
    assert.equal(layer?.sourceLayer, id);
    assert.equal(layer?.layerType, "fill");
    assert.equal(layer?.hasCustomStyle, true);
    assert.equal(layerStyles[id]?.["source-layer"], id);
    assert.ok(layerStyles[id]?.paint["fill-color"]);
  }
});

test("the Linha 6 route is a line in the same tileset", () => {
  const layer = layerById("linha6_tracado");
  assert.equal(layer?.tilesetId, TILESET);
  assert.equal(layer?.sourceLayer, "linha6_tracado");
  assert.equal(layer?.layerType, "line");
  assert.equal(layer?.hasCustomStyle, true);
  const style = layerStyles.linha6_tracado;
  assert.equal(style?.type, "line");
  assert.equal(style?.["source-layer"], "linha6_tracado");
  assert.ok(JSON.stringify(style?.paint["line-color"]).includes("#F16913"));
});

test("only the final layers read the Linha 6 tileset", () => {
  const ids = cityLayersConfig["São Paulo"]
    .filter((item) => item.tilesetId === TILESET)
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

test("Linha 6 layers sit under the catalog theme of what they measure", () => {
  const themes = Object.fromEntries(
    linha6Ids.map((id) => [id, layerById(id)?.theme]),
  );
  assert.deepEqual(themes, {
    bem_estar_linha6: "Multidisciplinar e Transversal",
    bem_estar_adensamento: "Multidisciplinar e Transversal",
    densidade_empregos_zona_od: "Trabalho e Renda",
    densidade_trabalhadores_zona_od: "Trabalho e Renda",
    preco_itbi_zona_od: "Habitação e Mercado Imobiliário",
    salarios_zona_od: "Trabalho e Renda",
    linha6_tracado: "Mobilidade",
  });
});

test("Trabalho e Renda comes right after Habitação in the sidebar", () => {
  const habitacao = THEME_ORDER.indexOf("Habitação e Mercado Imobiliário");
  assert.equal(THEME_ORDER[habitacao + 1], "Trabalho e Renda");
});
