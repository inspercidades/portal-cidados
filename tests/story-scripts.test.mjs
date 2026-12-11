import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Each story footer lists the public repositories with the study's code.
// Stories without a public repository list none, so the card stays hidden.
const expected = {
  "faixa-azul": ["https://github.com/inspercidades/faixa-azul"],
  adensamento: ["https://github.com/inspercidades/ic-densidade"],
  "desigualdades-em-saude-sp": [],
  "ilhas-de-calor": [],
};

function footerRepos(slug) {
  const source = readFileSync(
    new URL(
      `../src/app/[lang]/(app)/historias/(stories)/${slug}/components/footer.tsx`,
      import.meta.url,
    ),
    "utf8",
  );
  return source.match(/https:\/\/github\.com\/[^"\s]+/g) ?? [];
}

for (const [slug, repos] of Object.entries(expected)) {
  test(`${slug} footer links to its code repositories`, () => {
    assert.deepEqual(footerRepos(slug), repos);
  });
}

test(
  "habitacao footer links to its code repositories",
  { todo: "PR #9 replaces the placeholder links in this footer" },
  () => {
    assert.deepEqual(footerRepos("habitacao"), [
      "https://github.com/inspercidades/transporte_versus_adensamento",
    ]);
  },
);
