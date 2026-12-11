import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const src = new URL("../src/", import.meta.url);

// Transpiles a module and inlines its `@/` imports, so modules that import
// each other through the path alias load without a bundler.
function moduleUrl(file) {
  const source = readFileSync(file, "utf8");
  let javascript = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  javascript = javascript.replace(/from "@\/([^"]+)"/g, (_, path) => {
    const resolved = [".ts", ".tsx"]
      .map((ext) => new URL(`${path}${ext}`, src))
      .find((url) => existsSync(url));
    return `from "${moduleUrl(resolved)}"`;
  });
  return `data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`;
}

const load = (path) => import(moduleUrl(new URL(path, src)));

const { catalogData } = await load("lib/data/catalog.ts");
const { localizeCatalog, localizeTheme } = await load("i18n/catalog.ts");
const { chrome } = await load("i18n/messages/chrome.ts");
const { getStoryOverview } = await load("i18n/messages/story-overview.ts");
const { cityLayersConfig } = await load(
  "app/[lang]/(app)/mapas/lib/city-layers.ts",
);

const byId = new Map(catalogData.map((item) => [item.id, item]));

test("Loft and QuintoAndar keep the titles from the catalog sheet", () => {
  const expected = {
    7: "Contratos e anúncios imobiliários Loft [2019-2026]",
    12: "Contratos e anúncios imobiliários QuintoAndar [2011-2025]",
  };
  for (const [id, title] of Object.entries(expected)) {
    const item = byId.get(id);
    assert.equal(item.title, title);
    assert.deepEqual(
      item.dataset_info.map((dataset) => dataset.dataset_title),
      [title],
    );
  }
});

test("collection titles have an English version", () => {
  const en = new Map(localizeCatalog("en").map((item) => [item.id, item]));
  for (const id of ["7", "12"]) {
    assert.notEqual(en.get(id).title, byId.get(id).title, `catalog id ${id}`);
  }
});

test("the deaccessioned GeoSES collection is absent from the catalog", () => {
  assert.equal(byId.has("16"), false);
  const links = catalogData.flatMap((item) =>
    item.dataset_info.map((dataset) => dataset.dataset_link),
  );
  assert.equal(
    links.some((link) => link.includes("7IXFPX")),
    false,
  );
});

test("stories and map layers only point to catalog items that exist", () => {
  for (const locale of ["pt", "en"]) {
    for (const slug of [
      "habitacao",
      "ilhas-de-calor",
      "adensamento",
      "desigualdades-em-saude-sp",
      "faixa-azul",
    ]) {
      for (const id of getStoryOverview(locale, slug).datasetIds) {
        assert.ok(byId.has(id), `${slug} (${locale}) lists catalog id ${id}`);
      }
    }
  }
  for (const [city, layers] of Object.entries(cityLayersConfig)) {
    for (const layer of layers) {
      if (!layer.catalogItemId) continue;
      assert.ok(
        byId.has(layer.catalogItemId),
        `${city}/${layer.id} points to catalog id ${layer.catalogItemId}`,
      );
    }
  }
});

test("the GeoSES map layer keeps its sidebar theme without a catalog item", () => {
  const layer = cityLayersConfig["São Paulo"].find(
    (entry) => entry.id === "geoses-spo",
  );
  assert.equal(layer.theme, "Multidisciplinar e Transversal");
});

test("every theme a map layer can sit under has an English label", () => {
  const themes = new Set(catalogData.map((item) => item.theme));
  for (const layers of Object.values(cityLayersConfig)) {
    for (const layer of layers) if (layer.theme) themes.add(layer.theme);
  }
  for (const theme of themes) {
    assert.notEqual(localizeTheme("en", theme), theme, theme);
    assert.equal(localizeTheme("pt", theme), theme);
  }
});

test("access labels read as download or access via the secure room", () => {
  assert.equal(chrome.pt.catalog.download, "Disponível para download");
  assert.equal(chrome.pt.catalog.secureRoom, "Acesso via sala segura");
  assert.equal(chrome.en.catalog.download, "Available for download");
  assert.equal(chrome.en.catalog.secureRoom, "Access via secure room");
});
