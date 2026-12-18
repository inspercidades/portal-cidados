import type { Plan, Point3, Projection } from "../../anatomia/iso-kit";
import * as k from "../../anatomia/iso-kit";
import { type Casa, casario, ruido, type Telhado } from "../comum/casario";

/**
 * A rede de parques biblioteca, no método da skill Anatomy: uma base sobre
 * pés e um trecho de cidade em grade, 6 × 6 quarteirões, com o casario das
 * outras figuras, calçadas e ruas. Cinco quadras espalhadas pela grade são,
 * antes, terrenos vazios com mato e um ou dois barracos; depois, parques:
 * o chão aceso (a cor de destaque), árvores, bancos e gente.
 *
 * Mundo: x e y no chão, z para cima; 1 unidade ≈ 0,5 m. Ordem de pintura:
 * os quarteirões de trás para a frente e, em cada fileira, da esquerda para a
 * direita; dentro de cada um, as peças por profundidade.
 */

export const LARGURA = 600;
export const ALTURA = 900;

// ------------------------------------------------------------------ grade ---

const N = 6;
/** Lado de um quarteirão e largura de uma rua (com as calçadas). */
const Q = 58;
const RUA = 8;
const LADO = N * Q + (N + 1) * RUA;
const X0 = -LADO / 2;
const Y0 = -LADO / 2;
const quadra = (r: number, c: number): Plan => ({
  x: X0 + RUA + c * (Q + RUA),
  y: Y0 + RUA + r * (Q + RUA),
  w: Q,
  d: Q,
  r: 0,
});

/** As cinco quadras que viram parque (fileira, coluna), na ordem em que mudam. */
export const PARQUES: [number, number][] = [
  [1, 1],
  [0, 3],
  [2, 4],
  [4, 2],
  [5, 4],
];

/** Altura da calçada (o meio-fio). */
const CALCADA = 0.6;

// --------------------------------------------------------------- projeção ---

/**
 * O enquadramento: toda a profundidade da grade e a parte do meio da largura;
 * as colunas das pontas continuam além das bordas do painel.
 */
const RECORTE: Plan = {
  x: X0 + LADO * 0.17,
  y: Y0 + 4,
  w: LADO * 0.66,
  d: LADO - 8,
  r: 0,
};

export const P: Projection = k.fitProjection(
  [
    ...k.boxCorners(RECORTE, 0, 0),
    [RECORTE.x, RECORTE.y, 26],
    [RECORTE.x + RECORTE.w, RECORTE.y, 26],
  ],
  LARGURA,
  ALTURA,
  { pad: 0, azimuth: 72, elevation: 46 },
);

// Pavimentos de casa de bairro, mais baixos que os das figuras de encosta.
const { at, S, L, D, face } = casario(P, { andar: 7 });
const ANDAR_AQUI = 7;
/**
 * As árvores desta figura: um desenho próprio, leve (nesta escala a galhada
 * das outras figuras não aparece e pesava demais), no mesmo traço — a copa
 * num contorno irregular, translúcido, com dois ou três riscos de galho por
 * dentro, e o tronco. Quatro tipos, sorteados pela posição: copa redonda,
 * copa alta e estreita, copa larga em lobos e muda pequena; a altura e o
 * contorno também variam de uma para outra.
 */
function arvore(x: number, y: number, z: number, _grelha = false, _modelo = 0) {
  const sorte = (n: number) => ruido(x * 0.37 + n, y * 0.61 + n * 1.3);
  const tipo = Math.floor(sorte(1) * 4);
  const u = k.screenRise(1, P);
  const H = (tipo === 3 ? 14 : 19) + sorte(2) * 6;
  const [ox, oy] = at([x, y, z]);
  const n = (v: number) => v.toFixed(1);
  // Lobos da copa: (centro x, centro y, raio x, raio y), em unidades de altura.
  const lobos: [number, number, number, number][] =
    tipo === 0
      ? [[0, -0.64, 0.32, 0.3]]
      : tipo === 1
        ? [[0, -0.6, 0.2, 0.38]]
        : tipo === 2
          ? [
              [-0.24, -0.56, 0.24, 0.2],
              [0.24, -0.56, 0.24, 0.2],
              [0, -0.72, 0.26, 0.22],
            ]
          : [[0, -0.7, 0.3, 0.28]];
  const copa: string[] = [];
  lobos.forEach(([cx, cy, rx, ry], l) => {
    const pts: string[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const f = 0.85 + sorte(10 + i + l * 12) * 0.3;
      pts.push(
        `${n(ox + (cx + Math.cos(a) * rx * f) * H * u)} ${n(oy + (cy + Math.sin(a) * ry * f) * H * u)}`,
      );
    }
    copa.push(`M${pts.join("L")}Z`);
  });
  const topoTronco = oy - H * u * (tipo === 1 ? 0.42 : 0.5);
  const galhos = [`M${n(ox)} ${n(oy)}L${n(ox)} ${n(topoTronco)}`];
  for (let g = 0; g < 3; g++) {
    const dx = (g - 1) * H * u * 0.14;
    galhos.push(
      `M${n(ox)} ${n(topoTronco + H * u * 0.04)}L${n(ox + dx)} ${n(topoTronco - H * u * (0.12 + sorte(20 + g) * 0.08))}`,
    );
  }
  return `<g class="arvore-traco arvore-leve"><path class="arvore-folhas" d="${copa.join("")}"/><path class="arvore-galhos" d="${galhos.join("")}"/></g>`;
}
const fundoDe = (x: number, y: number) => k.depthOf([x, y, 0], P);

// ------------------------------------------------------------------- base ---

const BASE: Plan = { x: X0 - 4, y: Y0 - 4, w: LADO + 8, d: LADO + 8, r: 6 };
const BASE_H = 10;
const PE_H = 6;

function base() {
  const out = [
    `<path class="iso-halo" d="${k.haloOf(BASE, -BASE_H - PE_H, BASE_H, P)}"/>`,
  ];
  const pes = k
    .corners(BASE, 20)
    .sort(
      (a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P),
    );
  for (const [x, y] of pes) {
    out.push(
      S(k.cylinder(x, y, 8, -BASE_H - PE_H, 1.8, P, 28), { tone: "lo" }),
    );
    out.push(
      S(k.cylinder(x, y, 6.2, -BASE_H - PE_H + 1.8, PE_H - 1.8, P, 28), {
        tone: "mid",
      }),
    );
  }
  out.push(S(k.slabOf(BASE, -BASE_H, BASE_H, P, 8, 1.6), { tone: "mid" }));
  // As ruas: o asfalto é o tampo da base; as faixas do meio, tracejadas.
  const faixas: string[] = [];
  for (let i = 0; i <= N; i++) {
    const m = X0 + RUA / 2 + i * (Q + RUA);
    faixas.push(k.lineOnTop([m, Y0], [m, Y0 + LADO], 0, P));
    const n = Y0 + RUA / 2 + i * (Q + RUA);
    faixas.push(k.lineOnTop([X0, n], [X0 + LADO, n], 0, P));
  }
  out.push(L(faixas.join(""), { tone: "faint", dashed: true }));
  return out.join("");
}

// ------------------------------------------------------------- quarteirão ---

type Item = { d: number; svg: string };

/** O quarteirão: a calçada (o tampo, com o meio-fio) e as linhas do passeio. */
function calcada(q: Plan) {
  return (
    S(k.slabOf(q, 0, CALCADA, P, 1), { tone: "mid", crease: "none" }) +
    L(k.planOutline(k.insetPlan(q, 1.6), CALCADA, P, 1), { tone: "faint" })
  );
}

/**
 * A casa desta figura, simplificada (são mais de mil e, nesta escala, o
 * detalhe não aparece): só o volume e o telhado — duas águas, uma água ou
 * laje com platibanda.
 */
function casa(c: Casa) {
  const { x, y, w, d } = c.plano;
  const h = c.andares * ANDAR_AQUI;
  const yf = y + d;
  const out = [S(k.slabOf(c.plano, c.z, h, P, 1), { tone: "mid" })];
  const zt = c.z + h;
  const [x0, x1, y0, y1] = [x - 0.5, x + w + 0.5, y - 0.5, yf + 0.5];
  if (c.telhado === "duasAguas") {
    const ym = (y0 + y1) / 2;
    out.push(
      face(
        [
          [x0, y0, zt],
          [x1, y0, zt],
          [x1, ym, zt + 2.6],
          [x0, ym, zt + 2.6],
        ],
        1,
      ),
    );
    out.push(
      face(
        [
          [x1, y0, zt],
          [x1, y1, zt],
          [x1, ym, zt + 2.6],
        ],
        2,
      ),
    );
    out.push(
      face(
        [
          [x0, ym, zt + 2.6],
          [x1, ym, zt + 2.6],
          [x1, y1, zt],
          [x0, y1, zt],
        ],
        "top",
      ),
    );
  } else if (c.telhado === "umaAgua") {
    out.push(
      face(
        [
          [x1, y0, zt],
          [x1, y1, zt],
          [x1, y0, zt + 2],
        ],
        2,
      ),
    );
    out.push(
      face(
        [
          [x0, y0, zt + 2],
          [x1, y0, zt + 2],
          [x1, y1, zt],
          [x0, y1, zt],
        ],
        "top",
      ),
    );
  } else {
    out.push(
      L(k.planOutline(k.insetPlan(c.plano, 0.6), zt, P, 1), { tone: "faint" }),
    );
  }
  return out.join("");
}

/** Uma casa sorteada, com o tipo e os detalhes variando pela semente. */
/**
 * Gabarito de cada quarteirão: 0, baixo (quase só térreas, lotes menores);
 * 1, misto; 2, alto (lotes mais largos, de dois a quatro pavimentos).
 */
type Gabarito = 0 | 1 | 2;
const gabaritoDe = (r: number, c: number): Gabarito => {
  const g = ruido(r * 3.7 + 1, c * 2.9 + 5);
  return g < 0.33 ? 0 : g < 0.72 ? 1 : 2;
};
/** Quanto os lotes se alargam em cada gabarito. */
const LARGURA_DO_LOTE = [0.85, 1, 1.45];

function casaSorteada(
  x: number,
  y: number,
  w: number,
  d: number,
  s: (m: number) => number,
  frente: boolean,
  gabarito: Gabarito = 1,
): Casa {
  const t = s(5);
  const sobrado = gabarito === 0 ? t > 0.82 : gabarito === 1 ? t > 0.55 : true;
  const andares =
    gabarito === 2 ? 2 + Math.floor(s(11) * 2.6) : sobrado ? 2 : 1;
  const telhado: Telhado = sobrado
    ? t < 0.75
      ? "laje"
      : t < 0.86
        ? "ferros"
        : t < 0.94
          ? "duasAguas"
          : "umaAgua"
    : t < 0.2
      ? "duasAguas"
      : t < 0.34
        ? "umaAgua"
        : t < 0.42
          ? "ferros"
          : "laje";
  return {
    plano: { x, y, w, d, r: 0 },
    z: CALCADA,
    andares,
    recuo: sobrado && telhado === "laje" && s(6) > 0.65,
    balanco: sobrado && frente && s(7) > 0.8,
    telhado,
    caixa: false,
    antena: false,
    // Sem a textura de tijolo: nesta escala ela vira só peso no desenho.
    tijolo: false,
    varanda: sobrado && frente && s(9) > 0.6 ? 1 : -1,
    comercio: sobrado && frente && w > 6.5 && s(10) > 0.7,
    plantas: false,
  };
}

/**
 * Um quarteirão de casario: casas coladas em todo o contorno, de frente para
 * as quatro ruas (as fileiras de cima e de baixo correm ao longo de x; as
 * das laterais, ao longo de y, entre elas), lotes estreitos de larguras
 * sorteadas; no miolo, um par de fileiras e os quintais, sem árvores (as
 * árvores ficam só nos parques).
 */
function casario6(r: number, c: number): Item[] {
  const q = quadra(r, c);
  const itens: Item[] = [];
  const m = 1.6;
  const P0 = 7.5;
  const s0 = (n: number, m2: number) =>
    ruido(r * 13.1 + c * 5.3 + n * 1.3 + m2, n * 0.7 + m2 * 1.9 + c * 0.3);
  const g = gabaritoDe(r, c);
  const largo = LARGURA_DO_LOTE[g];
  // Fileiras de cima (0) e de baixo (1), ao longo de x.
  for (const f of [0, 1]) {
    let x = q.x + m;
    for (let n = 0; x < q.x + q.w - m - 2.5; n++) {
      const s = (k2: number) => s0(n + f * 40, k2);
      let w = (4.6 + s(1) * 3.4) * largo;
      if (x + w > q.x + q.w - m - 2.5) w = q.x + q.w - m - x;
      const d = P0 - s(2) * 1.6;
      const y = f === 0 ? q.y + m : q.y + q.d - m - d;
      itens.push({
        d: fundoDe(x + w / 2, y + d / 2),
        svg: casa(casaSorteada(x, y, w, d, s, f === 1, g)),
      });
      x += w;
    }
  }
  // Colunas da esquerda (0) e da direita (1), ao longo de y, entre as fileiras.
  for (const f of [0, 1]) {
    let y = q.y + m + P0;
    for (let n = 0; y < q.y + q.d - m - P0 - 2; n++) {
      const s = (k2: number) => s0(n + 80 + f * 40, k2);
      let d = (4.2 + s(1) * 2.6) * largo;
      if (y + d > q.y + q.d - m - P0 - 2) d = q.y + q.d - m - P0 - y;
      const w = P0 - s(2) * 1.6;
      const x = f === 0 ? q.x + m : q.x + q.w - m - w;
      itens.push({
        d: fundoDe(x + w / 2, y + d / 2),
        svg: casa(casaSorteada(x, y, w, d, s, f === 1, g)),
      });
      y += d;
    }
  }
  // O miolo: um par de fileiras de casas, de costas uma para a outra, no
  // meio; o resto são quintais.
  const x0 = q.x + m + P0 + 0.6;
  const x1 = q.x + q.w - m - P0 - 0.6;
  let y = q.y + q.d / 2 - 8;
  for (let f = 0; f < 2; f++) {
    const d = 7 + s0(300 + f, 1) * 1.5;
    let x = x0;
    for (let n = 0; x < x1 - 2.5; n++) {
      const s = (k2: number) => s0(400 + f * 40 + n, k2);
      let w = (4.6 + s(1) * 3.4) * largo;
      if (x + w > x1 - 2.5) w = x1 - x;
      // De vez em quando, um lote vago (quintal).
      if (s(3) >= 0.14)
        itens.push({
          d: fundoDe(x + w / 2, y + d / 2),
          svg: casa(casaSorteada(x, y, w, d, s, f % 2 === 1, g)),
        });
      x += w;
    }
    y += d + 0.3;
  }
  return itens;
}

// ------------------------------------------------------------------ antes ---

/** Antes: o terreno vazio, com mato, um ou dois barracos e a cerca caída. */
function terrenoVazio(k5: number, q: Plan): Item[] {
  const itens: Item[] = [];
  const mato: [number, number][] = [];
  for (let i = 0; i < 360; i++)
    mato.push(
      at([
        q.x + 2 + ruido(i, k5) * (q.w - 4),
        q.y + 2 + ruido(k5, i) * (q.d - 4),
        CALCADA,
      ]),
    );
  const trilha = k.onTop(
    [
      [q.x + 2, q.y + q.d - 4],
      [q.x + q.w * 0.45, q.y + q.d * 0.55],
      [q.x + q.w - 3, q.y + 3],
    ],
    CALCADA,
    P,
  );
  itens.push({
    d: -Infinity,
    svg:
      D(mato, { size: 0.35, tone: "faint" }) +
      L(trilha, { tone: "faint", dashed: true }),
  });
  const barracos = 2 + Math.floor(ruido(k5, 7) * 3);
  for (let b = 0; b < barracos; b++) {
    const x = q.x + 4 + ruido(k5, b) * (q.w - 14);
    const y = q.y + 4 + ruido(b, k5) * (q.d - 14);
    itens.push({
      d: fundoDe(x + 3, y + 3),
      svg: casa({
        plano: { x, y, w: 6.5, d: 5.5, r: 0 },
        z: CALCADA,
        andares: 1,
        recuo: false,
        balanco: false,
        telhado: "umaAgua",
        caixa: false,
        antena: false,
        tijolo: true,
        varanda: -1,
        comercio: false,
        plantas: false,
      }),
    });
  }
  // Uma árvore solta.
  itens.push({
    d: fundoDe(q.x + q.w - 6, q.y + q.d - 7),
    svg: arvore(q.x + q.w - 6, q.y + q.d - 7, CALCADA, false, 0),
  });
  return itens;
}

// ------------------------------------------------------------------ depois ---

/** Banco de praça. */
function banco(x: number, y: number, z: number) {
  return [
    S(
      k.slabOf({ x: x - 2.2, y: y - 0.4, w: 0.5, d: 0.8, r: 0 }, z, 1.2, P, 1),
      { tone: "mid", crease: "none" },
    ),
    S(
      k.slabOf({ x: x + 1.7, y: y - 0.4, w: 0.5, d: 0.8, r: 0 }, z, 1.2, P, 1),
      { tone: "mid", crease: "none" },
    ),
    S(
      k.slabOf(
        { x: x - 2.5, y: y - 0.8, w: 5, d: 1.6, r: 0.2 },
        z + 1.2,
        0.4,
        P,
        2,
      ),
      { tone: "mid" },
    ),
  ].join("");
}

/**
 * Depois: o parque. O chão aceso (a cor de destaque das figuras) cobre a
 * quadra, cortado por dois caminhos em diagonal; sobre ele, árvores, bancos
 * ao longo dos caminhos, a biblioteca (um bloco baixo, discreto, num canto) (as pessoas ficam numa camada à parte, no componente).
 */
function parque(k5: number, q: Plan): { chao: string; itens: Item[] } {
  const z = CALCADA + 0.3;
  const area: Plan = {
    x: q.x + 1.2,
    y: q.y + 1.2,
    w: q.w - 2.4,
    d: q.d - 2.4,
    r: 0,
  };
  const caminhos = [
    k.lineOnTop(
      [area.x, area.y + 1.5],
      [area.x + area.w - 1.5, area.y + area.d],
      z,
      P,
    ),
    k.lineOnTop(
      [area.x + 1.5, area.y],
      [area.x + area.w, area.y + area.d - 1.5],
      z,
      P,
    ),
    k.lineOnTop(
      [area.x, area.y + area.d - 1.5],
      [area.x + area.w - 1.5, area.y],
      z,
      P,
    ),
    k.lineOnTop(
      [area.x + 1.5, area.y + area.d],
      [area.x + area.w, area.y + 1.5],
      z,
      P,
    ),
  ];
  const chao =
    S(k.slabOf(area, CALCADA, 0.3, P, 1), {
      tone: "hi",
      lit: true,
      crease: "none",
    }) + L(caminhos.join(""), { tone: "lit" });
  const itens: Item[] = [];
  // A biblioteca: um bloco baixo e pequeno, claro, num dos cantos do fundo.
  const bw = (10 + ruido(k5, 21) * 4) * 3;
  const bd = 7 + ruido(k5, 22) * 2;
  const bx = k5 % 2 === 0 ? area.x + 3 : area.x + area.w - 3 - bw;
  const by = area.y + 3;
  // Árvores numa grade frouxa, fora do cruzamento dos caminhos e da biblioteca.
  const cx = q.x + q.w / 2;
  const cy = q.y + q.d / 2;
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      const x =
        area.x + 2.6 + i * ((area.w - 5.2) / 4) + (ruido(k5 + i, j) - 0.5) * 2;
      const y =
        area.y + 2.6 + j * ((area.d - 5.2) / 4) + (ruido(j, k5 + i) - 0.5) * 2;
      if (Math.hypot(x - cx, y - cy) < 7) continue;
      if (x > bx - 3 && x < bx + bw + 3 && y > by - 3 && y < by + bd + 4)
        continue;
      if (Math.abs(Math.abs(x - cx) - Math.abs(y - cy)) < 1.6) continue;
      if (ruido(i * 3 + k5, j * 7) < 0.15) continue;
      itens.push({ d: fundoDe(x, y), svg: arvore(x, y, z, false, 0) });
    }
  }
  // Bancos em volta do cruzamento.
  for (const [dx, dy] of [
    [0, -8],
    [0, 8],
    [-8, 0],
    [8, 0],
    [-14, -14],
    [14, 14],
  ] as [number, number][])
    itens.push({
      d: fundoDe(cx + dx, cy + dy),
      svg: banco(cx + dx, cy + dy, z),
    });
  itens.push({
    d: fundoDe(bx + bw / 2, by + bd / 2),
    svg: S(
      k.slabOf(
        { x: bx, y: by, w: bw, d: bd, r: 0 },
        z,
        (5 + ruido(k5, 23) * 2) * 2,
        P,
        1,
      ),
      { tone: "hi", crease: "lo" },
    ),
  });
  return { chao, itens };
}

// --------------------------------------------------------------- pessoas ---

const SILHUETAS = [
  "M-4 -85L-9 -82L-13 -50L-9 -49L-6 -64L-7 -44L-15 -2L-10 0L-1 -36L8 0L14 -2L6 -44L6 -64L10 -49L13 -50L9 -82L4 -85Z",
  "M-3 -85L-8 -82L-11 -52L-8 -51L-6 -64L-13 -34L-6 -34L-6 0L-2 0L-2 -34L2 -34L2 0L6 0L6 -34L13 -34L6 -64L8 -51L11 -52L8 -82L3 -85Z",
  "M-4 -85L-9 -82L-11 -46L-7 -46L-6 -64L-6 -44L-8 0L-3 0L0 -36L3 0L8 0L6 -44L6 -64L8 -60L17 -58L17 -44L8 -46L9 -82L4 -85Z",
];

export function pessoaSvg(variante: number) {
  const tipo = variante % 4;
  const crianca = tipo === 3;
  const [ox, oy] = at([0, 0, 0]);
  const escala =
    k.screenRise(crianca ? 2.2 : 3.4 + (variante % 3) * 0.15, P) / 100;
  const i = crianca ? 0 : tipo;
  return `<g class="silhueta" transform="translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${escala.toFixed(4)})"><path d="${SILHUETAS[i]}"/><circle cx="0" cy="-93" r="7.2"/></g>`;
}

/**
 * Quem usa cada parque: gente parada e gente indo e vindo pela praça e pela
 * quadra, fora do prédio. Dois pontos por pessoa (iguais para quem está
 * parado), uma fase e um ritmo.
 */
export const NOS_PARQUES: {
  parque: number;
  a: Point3;
  b: Point3;
  fase: number;
  ritmo: number;
}[] = (() => {
  const lista: {
    parque: number;
    a: Point3;
    b: Point3;
    fase: number;
    ritmo: number;
  }[] = [];
  PARQUES.forEach(([r, c], k5) => {
    const q = quadra(r, c);
    const ponto = (n: number): Point3 => {
      // Na metade da frente da quadra (a de trás é do prédio).
      const x = q.x + 3 + ruido(n, k5 * 3.3) * (q.w - 6);
      const y = q.y + q.d * 0.5 + ruido(k5 * 1.9, n) * (q.d * 0.5 - 3);
      return [x, y, CALCADA + 0.02];
    };
    for (let n = 0; n < 28; n++) {
      const a = ponto(n * 2 + 1);
      const parado = ruido(n, k5 + 4) < 0.4;
      lista.push({
        parque: k5,
        a,
        b: parado ? a : ponto(n * 2 + 2),
        fase: ruido(n, k5) * 40,
        ritmo: 0.6 + ruido(k5, n + 2) * 0.5,
      });
    }
  });
  return lista;
})();

// --------------------------------------------------------------- montagem ---

function corpo() {
  const out = [base()];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const q = quadra(r, c);
      out.push(calcada(q));
      const k5 = PARQUES.findIndex(([pr, pc]) => pr === r && pc === c);
      if (k5 < 0) {
        out.push(
          ...casario6(r, c)
            .sort((a, b) => a.d - b.d)
            .map((i) => i.svg),
        );
        continue;
      }
      const antes = terrenoVazio(k5, q).sort((a, b) => a.d - b.d);
      const { chao, itens } = parque(k5, q);
      const depois = itens.sort((a, b) => a.d - b.d);
      out.push(`<g data-antes="${k5}">${antes.map((i) => i.svg).join("")}</g>`);
      out.push(`<g data-depois="${k5}">${chao}</g>`);
      for (const i of depois) out.push(`<g data-depois="${k5}">${i.svg}</g>`);
    }
  }
  return out.join("");
}

export const CORPO = corpo();

export const translada = (p: Point3) => k.translateAlong(P, p);
