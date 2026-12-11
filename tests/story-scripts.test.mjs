import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

async function loadTypescript(path) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const javascript = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  return import(
    `data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`
  );
}

const { catalogData } = await loadTypescript("../src/lib/data/catalog.ts");
const { getStoryOverview } = await loadTypescript(
  "../src/i18n/messages/story-overview.ts",
);

// The footer lists the code repositories of the catalog items in the story's
// `datasetIds` (see getStoryResources in src/lib/data/story-resources.ts).
function footerRepos(locale, slug) {
  const byId = new Map(catalogData.map((item) => [item.id, item]));
  const repos = getStoryOverview(locale, slug).datasetIds.flatMap(
    (id) => byId.get(id)?.githubLinks ?? [],
  );
  return [...new Set(repos.filter(Boolean))];
}

// Stories without a public repository list none, so the card stays hidden.
const expected = {
  "faixa-azul": ["https://github.com/inspercidades/faixa-azul"],
  adensamento: ["https://github.com/inspercidades/ic-densidade"],
  "desigualdades-em-saude-sp": ["https://github.com/inspercidades/geoses"],
  "ilhas-de-calor": [],
};

for (const locale of ["pt", "en"]) {
  for (const [slug, repos] of Object.entries(expected)) {
    test(`${slug} footer links to its code repositories (${locale})`, () => {
      assert.deepEqual(footerRepos(locale, slug), repos);
    });
  }
}

test(
  "habitacao footer links to its code repositories",
  { todo: "needs catalog item 17 and its id in the story's datasetIds" },
  () => {
    assert.deepEqual(footerRepos("pt", "habitacao"), [
      "https://github.com/inspercidades/transporte_versus_adensamento",
    ]);
  },
);
