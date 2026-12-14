// The housing story claims numbers in its text and paints the map from
// data/estudo/*.json, both generated from Vitor Carboni's study by
// geoportal/staging/historia_5_estudo_json.R in
// inspercidades/portalcidados-data. These tests fail when the copy and the data
// drift apart, e.g. after regenerating the data from a new study commit.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const STORY = "../src/app/[lang]/(app)/historias/(stories)/habitacao";
const json = (name) =>
  JSON.parse(
    readFileSync(new URL(`${STORY}/data/estudo/${name}`, import.meta.url)),
  );
const zonas = json("zonas.json").zonas;
const linha6 = json("linha6.json");
const resumo = json("resumo.json");

async function loadCopy() {
  const path = "../src/i18n/messages/stories/habitacao.ts";
  const source = readFileSync(new URL(path, import.meta.url), "utf8").replace(
    'import "server-only";',
    "",
  );
  const javascript = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext },
  }).outputText;
  const module = await import(
    `data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`
  );
  return module.habitacaoCopy;
}
const copy = await loadCopy();
const pt = copy.pt;
const text = (locale) => JSON.stringify(copy[locale]);

const round = (value, digits = 0) => Number(value.toFixed(digits));
const fmt = (locale, value, digits) =>
  value.toLocaleString(locale === "pt" ? "pt-BR" : "en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const fmtUpTo = (locale, value, digits) =>
  value.toLocaleString(locale === "pt" ? "pt-BR" : "en-US", {
    maximumFractionDigits: digits,
  });
const has = (locale, fragment) =>
  assert.ok(
    text(locale).includes(fragment),
    `${locale} copy should contain "${fragment}"`,
  );

test("the map has every OD zone and the study sample is the 325 of the text", () => {
  assert.equal(zonas.length, 343);
  assert.deepEqual(
    zonas.map((zone) => zone.id),
    Array.from({ length: 343 }, (_, index) => index + 1),
  );
  const sample = zonas.filter((zone) => zone.amostra);
  assert.equal(sample.length, resumo.zonas.amostra);
  assert.equal(sample.length, 325);
  assert.deepEqual(
    zonas.filter((zone) => !zone.amostra).map((zone) => zone.id),
    resumo.zonas.foraDaAmostra,
  );
  has("pt", "325 zonas");
  has("en", "325 zones");
});

test("zone classes are valid and deciles split the sample in tenths", () => {
  const sample = zonas.filter((zone) => zone.amostra);
  for (const key of ["decilMoradia", "decilEmprego"]) {
    const counts = Array(10).fill(0);
    for (const zone of sample) counts[zone[key]]++;
    for (const n of counts) assert.ok(n === 32 || n === 33, `${key}: ${n}`);
  }
  // Both scenarios share one set of welfare classes, so a colour means the
  // same gain in both maps.
  const limits = resumo.legendas.bemEstar;
  const last = limits.length - 2;
  const classes = {
    classeTransporte: "bemEstarTransporte",
    classeAdensamento: "bemEstarAdensamento",
  };
  for (const [key, value] of Object.entries(classes)) {
    for (const zone of sample) {
      const cls = zone[key];
      assert.ok(cls >= 0 && cls <= last, `${key} of ${zone.id}`);
      // Zone values are rounded to 4 digits; allow that much slack.
      assert.ok(zone[value] >= limits[cls] - 1e-4, `${zone.id} below class`);
      assert.ok(zone[value] <= limits[cls + 1] + 1e-4, `${zone.id} above`);
    }
  }
  // Excluded zones carry no values.
  for (const zone of zonas.filter((item) => !item.amostra)) {
    assert.equal(zone.bemEstarTransporte, undefined);
  }
});

test("legend labels are the data's breaks", () => {
  const ranges = (locale, limits, digits, upTo) =>
    limits
      .slice(0, -1)
      .map(
        (low, index) =>
          `${(upTo ? fmtUpTo : fmt)(locale, low, digits)} – ${(upTo ? fmtUpTo : fmt)(locale, limits[index + 1], digits)}`,
      );
  for (const locale of ["pt", "en"]) {
    const map = copy[locale].map;
    assert.deepEqual(
      map.legendMora.classes,
      ranges(locale, resumo.legendas.moradoresHa, 1, true),
    );
    assert.deepEqual(
      map.legendTrab.classes,
      ranges(locale, resumo.legendas.empregosHa, 1, true),
    );
    assert.deepEqual(
      map.legendBemEstar.classes,
      ranges(locale, resumo.legendas.bemEstar, 2, false),
    );
  }
});

test("city cards match the baseline data", () => {
  const city = resumo.cidade;
  // "quase 7 em cada 10 trabalhadores moram a mais de 10 km da Sé"
  assert.equal(city.raioLongeKm, 10);
  assert.ok(city.longeMoradoresPct > 65 && city.longeMoradoresPct < 70);
  has("pt", "quase 7 em cada 10 trabalhadores moram a mais de 10 km da Sé");
  // "As zonas mais cheias de moradores ficam no centro"
  assert.ok(city.decilTopoMoradia.distanciaMediaSeKm < 6);
  // "Um em cada cinco empregos da cidade está em apenas 33 das 325 zonas,
  // todas a menos de 9 km da Sé"
  const top = city.decilTopoEmpregos;
  assert.ok(top.distanciaMaxSeKm < 9);
  assert.ok(top.empregosPct >= 19 && top.empregosPct < 22);
  has(
    "pt",
    `Um em cada cinco empregos da cidade está em apenas ${top.zonas} das 325 zonas`,
  );
  has(
    "en",
    `One in five of the city's jobs is in just ${top.zonas} of the 325 zones`,
  );
  // Within 5 km of Sé: a quarter of the jobs, a tenth of the workers
  assert.equal(city.raioCentroKm, 5);
  assert.ok(city.centroEmpregosPct > 22 && city.centroEmpregosPct < 25);
  assert.ok(city.centroMoradoresPct < 10);
  // The ITBI price per m² is untreated, so neither the data nor the copy
  // cites it.
  assert.equal(city.precoM2Mediana, undefined);
  assert.equal(city.precoM2MedianaCentro, undefined);
  for (const locale of ["pt", "en"]) {
    assert.ok(!/mediana d[oa] (cidade|preço)|city median/.test(text(locale)));
  }
});

test("metro cards match the transport scenario", () => {
  const t = resumo.transporte;
  has("pt", `${t.estacoes} estações`);
  // Linha 1-Azul at São Joaquim and Linha 4-Amarela at Higienópolis-Mackenzie
  has(
    "pt",
    "ligando a Brasilândia, na Zona Norte, à estação São Joaquim, no Centro",
  );
  has("pt", "duas integrações com outras linhas de metrô");
  // Part of the line opened in July 2026; the study simulates all of it.
  has("pt", "colocá-la em operação por inteiro");
  has("en", "bring all of it into operation");
  has("en", "two other metro lines");
  assert.equal(linha6.estacoes.length, 15);
  // "+0,64%", "R$ 1,3 bilhão por ano, ou R$ 209 por trabalhador"
  has("pt", `+${fmt("pt", round(t.bemEstarAgregado, 2), 2)}%`);
  has("en", `+${fmt("en", round(t.bemEstarAgregado, 2), 2)}%`);
  has(
    "pt",
    `R$ ${fmt("pt", round(t.variacaoCompensatoriaAnualTotal / 1e9, 1), 1)} bilhão`,
  );
  has(
    "pt",
    `R$ ${round(t.variacaoCompensatoriaAnualPorTrabalhador)} por trabalhador`,
  );
  // "Em 30 anos, a linha devolve quase o dobro do que custou" (5% a.a.)
  const bc = t.beneficioCusto.find(
    (row) => row.horizonteAnos === 30 && row.taxaDesconto === 0.05,
  ).razao;
  assert.ok(bc >= 1.9 && bc < 2);
  has("pt", "quase o dobro");
  // "Nenhuma piora. Mesmo bairros longe dos trilhos ganham perto de 0,5%"
  assert.equal(t.ganhoZonal.zonasComGanho, 325);
  assert.ok(t.ganhoZonal.minimo > 0);
  has("pt", `perto de ${fmt("pt", round(t.ganhoZonal.mediana, 1), 1)}%`);
  // "até 5,5%"
  has("pt", `até ${fmt("pt", round(t.ganhoZonal.maximo, 1), 1)}%`);
  // "em Vila Terezinha e Vila Souza ... a população cresce mais de 35%"
  assert.deepEqual(t.zonasMoradores35.map((zone) => zone.nome).sort(), [
    "Vila Souza",
    "Vila Terezinha",
  ]);
  has("pt", "em Vila Terezinha e Vila Souza");
  // Both border the zone of the Brasilândia station.
  const brasilandia = linha6.estacoes.find((s) => s.nome === "Brasilândia");
  assert.equal(brasilandia.zona, 125);
});

test("the central-stretch card names the right stations and ranges", () => {
  const t = resumo.transporte;
  const byStation = Object.fromEntries(
    linha6.estacoes.map((station) => [station.nome, station.zona]),
  );
  const stations = [
    "14 Bis-Saracura",
    "FAAP-Pacaembu",
    "PUC-Cardoso de Almeida",
    "Sesc Pompeia",
  ];
  const zones = stations.map((name) =>
    t.trechoCentral.find((zone) => zone.id === byStation[name]),
  );
  const span = (key) => {
    const values = zones.map((zone) => round(zone[key]));
    return [Math.min(...values), Math.max(...values)];
  };
  assert.deepEqual(span("empregos"), [18, 24]);
  assert.deepEqual(span("precoM2"), [15, 21]);
  has(
    "pt",
    "os empregos saltam entre 18% e 24% e o preço do metro quadrado sobe entre 15% e 21%",
  );
  for (const name of stations) has("pt", name);
  // "perto das quatro primeiras estações ... os moradores diminuem quase 2%"
  assert.ok(
    t.primeirasEstacoesMoradores < -1.5 && t.primeirasEstacoesMoradores > -2,
  );
  has("pt", "os moradores diminuem quase 2%");
});

test("densification cards match the land-use scenario", () => {
  const a = resumo.adensamento;
  assert.deepEqual(
    a.zonasAdensadas.map((zone) => zone.id),
    [1, 2, 3, 4, 5, 6, 35, 36],
  );
  assert.deepEqual(
    zonas.filter((zone) => zone.adensada).map((zone) => zone.id),
    a.zonasAdensadas.map((zone) => zone.id),
  );
  // "5,3 milhões de metros quadrados a mais, um acréscimo de 28%"
  has("pt", `${fmt("pt", round(a.areaAdicionalM2 / 1e6, 1), 1)} milhões`);
  has("pt", `acréscimo de ${round(a.taxaAdensamento * 100)}%`);
  has("pt", `R$ ${fmt("pt", resumo.orcamento / 1e9, 1)} bilhões`);
  // "o preço do metro quadrado cai cerca de 5%, os empregos crescem 18% e a
  // população, 4%"
  const m = a.zonasAdensadasMedia;
  has(
    "pt",
    `cai cerca de ${-round(m.precoM2)}%, os empregos crescem ${round(m.empregos)}% e os trabalhadores residentes, ${round(m.moradores)}%`,
  );
  // "+0,55%", "R$ 1,1 bilhão", "1,7 vez"
  has("pt", `+${fmt("pt", round(a.bemEstarAgregado, 2), 2)}%`);
  has(
    "pt",
    `R$ ${fmt("pt", round(a.variacaoCompensatoriaAnualTotal / 1e9, 1), 1)} bilhão`,
  );
  const bc = a.beneficioCusto.find(
    (row) => row.horizonteAnos === 30 && row.taxaDesconto === 0.05,
  ).razao;
  has("pt", `${fmt("pt", round(bc, 1), 1)} vez`);
  // "nenhuma zona ganha menos de 0,44%. E, em 228 das 325 zonas"
  has("pt", `menos de ${fmt("pt", round(a.ganhoZonal.minimo, 2), 2)}%`);
  has("pt", `${resumo.comparacao.adensamento} das 325 zonas`);
  // Conclusion: "o preço do metro quadrado cai perto de 1% na cidade inteira"
  assert.equal(round(a.precoM2MediaCidade), -1);
  assert.ok(a.zonasPrecoCai >= 324);
  has("pt", "cai perto de 1% na cidade inteira");
  // Conclusion: "devolve mais por real investido em todas as combinações de
  // prazo e taxa de desconto testadas"
  has("pt", "em todas as combinações de prazo e taxa de desconto testadas");
  has("en", "in every combination of time horizon and discount rate tested");
  for (const row of resumo.transporte.beneficioCusto) {
    const other = a.beneficioCusto.find(
      (item) =>
        item.horizonteAnos === row.horizonteAnos &&
        item.taxaDesconto === row.taxaDesconto,
    );
    assert.ok(row.razao > other.razao);
  }
});

test("Line 6 runs from São Joaquim to Brasilândia through 15 stations", () => {
  const names = linha6.estacoes.map((station) => station.nome);
  assert.equal(names[0], "São Joaquim");
  assert.equal(names.at(-1), "Brasilândia");
  const km = ([lng1, lat1], [lng2, lat2]) =>
    Math.hypot((lng1 - lng2) * 102.1, (lat1 - lat2) * 110.6);
  const first = [linha6.estacoes[0].lng, linha6.estacoes[0].lat];
  const last = [linha6.estacoes.at(-1).lng, linha6.estacoes.at(-1).lat];
  assert.ok(km(linha6.tracado[0], first) < 0.05);
  assert.ok(km(linha6.tracado.at(-1), last) < 0.05);
  // Geometric lengths are not the official/project length (15.3 km). Keep
  // these separate: the supplied full geometry is about 14.72 km long.
  assert.ok(
    linha6.comprimentoEntreTerminaisKm > 12.5 &&
      linha6.comprimentoEntreTerminaisKm < linha6.comprimentoTracadoKm,
  );
  assert.ok(linha6.comprimentoTracadoKm < 15.3);
  assert.equal(pt.scenarios.cards[1].rest.includes("15,3 km"), true);
});
