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
const { catalogData, filterOptions } = await loadTypescript(
  "../src/lib/data/catalog.ts",
);

test("archived datasets are absent from the public catalog", () => {
  const byId = new Map(catalogData.map((item) => [item.id, item]));
  assert.equal(byId.has("6"), false, "ITBI collection must be hidden");
  const permits = byId.get("1");
  assert.equal(
    permits?.title,
    "Alvarás de licenciamento de novas edificações [2004-2021]",
  );
  assert.equal(permits?.periodEnd, 2021);
  assert.deepEqual(
    permits?.dataset_info.map((dataset) => dataset.dataset_title),
    ["Alvarás de licenciamento de novas edificações [2004-2021]"],
  );
  assert.match(permits.dataset_info[0].dataset_link, /FK2\/7A3HSJ$/);
});

test("combined Census and IPTU datasets credit both sources", () => {
  const density = catalogData.find((item) => item.id === "2");
  const combined = density.dataset_info.filter((item) =>
    item.dataset_title.includes("[2022, 2024]"),
  );
  assert.equal(combined.length, 2);
  for (const dataset of combined) {
    assert.match(dataset.source, /IBGE/);
    assert.match(dataset.source, /Prefeitura de São Paulo/);
  }
});

test("catalog collections keep the GeoPortal links and filter values", () => {
  const byId = new Map(catalogData.map((item) => [item.id, item]));
  assert.equal(byId.size, catalogData.length);

  const linkedIds = new Set(
    Object.values(cityLayersConfig)
      .flat()
      .map((layer) => layer.catalogItemId)
      .filter(Boolean),
  );
  for (const id of linkedIds)
    assert.ok(byId.has(id), `Missing catalog ID ${id}`);

  for (const [id, title] of Object.entries({
    2: "Densidade",
    8: "Maré",
    9: "mortalidade",
    14: "Sinistros",
    15: "Faixa Azul",
    16: "GeoSES",
  })) {
    assert.ok(
      byId.get(id)?.title.includes(title),
      `Catalog ID ${id} changed collection`,
    );
  }

  for (const item of catalogData) {
    assert.ok(
      filterOptions.themes.includes(item.theme),
      `${item.id}: unknown theme`,
    );
    assert.ok(
      filterOptions.regions.includes(item.region),
      `${item.id}: unknown region`,
    );
    assert.ok(
      filterOptions.accessMethods.includes(item.accessMethod),
      `${item.id}: unknown access method`,
    );
  }
});

test("catalog data includes publication dates and source metadata", () => {
  for (const item of catalogData) {
    assert.match(item.createdAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.notEqual(
      item.createdAt,
      "2026-09-25",
      `${item.id}: placeholder date`,
    );
    assert.ok(item.sources.length > 0, `${item.id}: missing source`);
    assert.ok(item.periodStart <= item.periodEnd, `${item.id}: invalid period`);
    assert.ok(Array.isArray(item.formats), `${item.id}: missing formats`);
    assert.ok(item.dataset_info.length > 0, `${item.id}: missing datasets`);
    for (const dataset of item.dataset_info) {
      assert.ok(dataset.source, `${item.id}: dataset missing source`);
      assert.ok(
        Array.isArray(dataset.formats),
        `${item.id}: dataset missing formats`,
      );
    }
  }
});

test("catalog collections link to their public code repositories", () => {
  const expected = {
    2: ["https://github.com/inspercidades/ic-densidade"],
    10: ["https://github.com/inspercidades/data-pemob"],
    14: ["https://github.com/inspercidades/faixa-azul"],
    15: ["https://github.com/inspercidades/faixa-azul"],
    16: ["https://github.com/inspercidades/geoses"],
  };
  for (const item of catalogData) {
    assert.deepEqual(
      item.githubLinks,
      expected[item.id] ?? [],
      `catalog id ${item.id} githubLinks`,
    );
    assert.equal("github" in item, false, `catalog id ${item.id} github`);
  }
});

test("collection repositories gather the links of their datasets", () => {
  const repo = /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+$/;
  for (const item of catalogData) {
    const datasetLinks = item.dataset_info
      .map((dataset) => dataset.github_link)
      .filter((link) => link !== null);
    for (const link of datasetLinks) {
      assert.match(link, repo, `catalog id ${item.id} github_link`);
    }
    assert.deepEqual(item.githubLinks, [...new Set(datasetLinks)]);
  }
});
