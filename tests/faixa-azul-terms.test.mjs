import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// The Faixa Azul is a preferential lane: motorcyclists may use it, and other
// vehicles are not barred from it. The story and the catalog must not call it
// exclusive, dedicated or reserved.
const files = [
  "../src/i18n/messages/stories/faixa-azul.ts",
  "../src/i18n/messages/story-overview.ts",
  "../src/i18n/messages/story-meta.ts",
  "../src/i18n/messages/listings.ts",
  "../src/lib/data/stories.ts",
  "../src/app/[lang]/(app)/historias/(stories)/faixa-azul/constants.ts",
  "../src/app/[lang]/(app)/mapas/lib/city-layers.ts",
  "../src/lib/data/catalog.ts",
  "../src/i18n/catalog.ts",
];

// Text that may keep one of the terms: the definition itself, which says what
// the lane is not.
const allowed = ["mas não exclusiva", "but not an exclusive one"];

const forbidden =
  /exclusiv|dedicad|reservad|dedicated|exclusive|motorcycle-only|reserved|preferred/i;

function laneLines(path) {
  let source = readFileSync(new URL(path, import.meta.url), "utf8");
  for (const text of allowed) source = source.replaceAll(text, "");
  return source
    .split("\n")
    .filter((line) => /faixa|lane|moto/i.test(line) && forbidden.test(line));
}

for (const path of files) {
  test(`${path} calls the Faixa Azul a preferential lane`, () => {
    assert.deepEqual(laneLines(path), []);
  });
}
