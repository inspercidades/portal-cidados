import type { Plan, Point3, Projection } from "../../anatomia/iso-kit";
import * as k from "../../anatomia/iso-kit";
import { arvores } from "../comum/arvore";
import { casario, casasNoLote, ruido } from "../comum/casario";

/**
 * Uma ponte do PUI, antes e depois, no método da skill Anatomy. Uma base sobre
 * pés; um córrego no seu canal de pedra atravessando a base ao longo de x; uma
 * margem de cada lado, com o casario (as mesmas casas da Fig. 1).
 *
 * Antes: a beira de cada margem é fechada por uma grade e as pessoas andam só
 * do seu lado. Depois: a grade sai, a ponte (a peça acesa) desce para o lugar,
 * as cabeceiras viram pracinhas e as pessoas passam a atravessar.
 *
 * Mundo: x e y no chão, z para cima; 1 unidade ≈ 0,5 m, como na Fig. 1. A
 * margem de trás fica em y < 0; a da frente, em y > 0.
 */

export const LARGURA = 600;
export const ALTURA = 900;

const BASE: Plan = { x: -78, y: -136, w: 156, d: 272, r: 6 };
const BASE_H = 14;
const PE_H = 6;

/** Meia largura do canal e altura das margens. */
export const CANAL = 14;
export const Z_MARGEM = 12;
const X0 = -72;
const X1 = 72;
const Y_FUNDO = -130;
const Y_FRENTE = 130;

/** A ponte: meia largura do tabuleiro, comprimento e altura do piso. */
export const PONTE_W = 5.6;
/** A ponte vence só o canal: o tabuleiro encosta na borda de cada margem, no nível da calçada. */
export const PONTE_MEIO = CANAL;
/** Os guarda-corpos avançam até a linha da grade, em cada margem. */
const Y_GRADE = CANAL + 1.4;
export const Z_PONTE = Z_MARGEM;
/** Espessura do tabuleiro. */
const TABULEIRO = 1.4;

/** Fileiras de lotes em cada margem (de trás para a frente). */
const FILAS_TRAS: [number, number][] = [
  [-128, -100],
  [-100, -72],
  [-72, -44],
];
const FILAS_FRENTE: [number, number][] = [
  [44, 72],
  [72, 100],
  [100, 128],
];
/**
 * Lotes de cada fileira. Entre -RUA e RUA não há casas: é a rua de pedestres
 * que sai da cabeceira da ponte para dentro de cada bairro.
 */
const RUA = 9;
const LOTES: [number, number][] = [
  [-71, -50],
  [-50, -30],
  [-30, -RUA],
  [RUA, 30],
  [30, 50],
  [50, 71],
];

/** Região que o enquadramento mostra: a ponte, as pracinhas e as primeiras fileiras. O resto da maquete continua além das bordas do painel. */
const RECORTE: Plan = { x: -58, y: -78, w: 116, d: 150, r: 0 };

export const P: Projection = k.fitProjection(
  [...k.boxCorners(RECORTE, 0, 26)],
  LARGURA,
  ALTURA,
  { pad: 0, azimuth: 72, elevation: 38 },
);

const { muro, casa, at, S, L, D } = casario(P);
const arvore = arvores(P);

// ------------------------------------------------------------------- base ---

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
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: "faint" }));
  const parafusos = k.corners(BASE, 11);
  out.push(
    L(parafusos.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), {
      tone: "lo",
    }),
  );
  out.push(
    D(
      parafusos.map(([x, y]) => at([x, y, 0])),
      { size: 0.5 },
    ),
  );
  return out.join("");
}

// ---------------------------------------------------------------- margens ---

/** O chão de uma margem, com o muro de pedra nas faces que aparecem. */
function margem(de: number, ate: number, frenteAparece: boolean) {
  const chao: Plan = { x: X0, y: de, w: X1 - X0, d: ate - de, r: 0 };
  return (
    S(k.slabOf(chao, 0, Z_MARGEM, P, 1), { tone: "mid", crease: "none" }) +
    muro(X0, X1, de, ate, Z_MARGEM, frenteAparece ? -1 : Infinity, -1)
  );
}

/**
 * Casario de uma margem, de trás para a frente e da esquerda para a direita.
 * Na da frente, os lotes junto à rua (na linha de visão da ponte) ficam
 * baixos: um andar na primeira fileira, até dois na segunda.
 */
function casarioDe(filas: [number, number][], semente: number, frente = false) {
  const out: string[] = [];
  const margemDe = frente ? "frente" : "tras";
  filas.forEach(([de, ate], r) => {
    for (const [x0, x1] of LOTES) {
      // Quem anda pela rua desta fileira entra aqui: depois dos lotes da
      // esquerda, antes dos da direita.
      if (x0 === RUA) out.push(`<g data-pessoas="rua-${margemDe}-${r}"></g>`);
      const junto = Math.min(Math.abs(x0), Math.abs(x1)) <= RUA + 0.5;
      const maxAndares = frente && junto && r < 2 ? r + 1 : undefined;
      for (const cs of casasNoLote({
        x0,
        x1,
        de,
        ate,
        z: Z_MARGEM,
        r: semente + r,
        maxAndares,
      }))
        out.push(casa(cs));
    }
  });
  return out.join("");
}

/** Fileira de árvores ao longo da beira de uma margem, junto à grade, fora da pracinha (só no depois). */
function arvoresDaBeira(lado: 1 | -1) {
  const y = lado * (Y_GRADE + 4.2);
  const xs: number[] = [];
  for (let x = X0 + 6; x <= X1 - 6; x += 13) if (Math.abs(x) > 30) xs.push(x);
  return xs.map((x) => arvore(x, y, Z_MARGEM)).join("");
}

/** Rua de pedestres entre os lotes, da calçada da beira até o fundo da margem. */
function rua(y0: number, y1: number) {
  const linhas: string[] = [
    k.lineOnTop([-RUA + 1.5, y0], [-RUA + 1.5, y1], Z_MARGEM, P),
    k.lineOnTop([RUA - 1.5, y0], [RUA - 1.5, y1], Z_MARGEM, P),
  ];
  for (let y = Math.min(y0, y1) + 4; y < Math.max(y0, y1); y += 4)
    linhas.push(k.lineOnTop([-RUA + 1.5, y], [RUA - 1.5, y], Z_MARGEM, P));
  return L(linhas.join(""), { tone: "faint" });
}

/** Calçada ao longo da beira: o meio-fio e as juntas do piso. */
function calcada(y0: number, y1: number) {
  const linhas: string[] = [
    k.lineOnTop([X0, y0], [X1, y0], Z_MARGEM, P),
    k.lineOnTop([X0, y1], [X1, y1], Z_MARGEM, P),
  ];
  for (let x = X0 + 6; x < X1; x += 6)
    linhas.push(k.lineOnTop([x, y0], [x, y1], Z_MARGEM, P));
  return L(linhas.join(""), { tone: "faint" });
}

// ---------------------------------------------------------------- córrego ---

function corrego() {
  const agua: Plan = { x: X0, y: -CANAL, w: X1 - X0, d: CANAL * 2, r: 0 };
  const out = [
    S(k.slabOf(agua, 0, 2.4, P, 1), {
      tone: "lo",
      crease: "none",
      className: "agua",
    }),
  ];
  // Correnteza: traços que andam ao longo do canal (o CSS do kit anima os data-flow).
  for (const y of [-9, -3.5, 2, 7.5])
    out.push(
      L(k.lineOnTop([X0 + 2, y], [X1 - 2, y], 2.4, P), {
        tone: "lo",
        flow: true,
        className: "correnteza",
      }),
    );
  // Pedras no leito, junto às margens.
  for (const [x, y, r] of [
    [-60, -11, 1.6],
    [-28, 10, 1.2],
    [24, -10.5, 1.4],
    [56, 11, 1.8],
  ] as const)
    out.push(S(k.cylinder(x, y, r, 2.4, 0.8, P, 14, 0.4), { tone: "mid" }));
  return out.join("");
}

// ------------------------------------------------------------------ grade ---

/** Vão da grade onde a ponte chega. */
/** A grade termina exatamente na linha do guarda-corpo da ponte. */
const VAO = PONTE_W - 0.4;

/** Trecho de grade na beira de uma margem, de xa a xb: mourões, dois tubos e a tela. */
function grade(y: number, xa = X0 + 1, xb = X1 - 1) {
  const z = Z_MARGEM;
  const out: string[] = [];
  const tela: string[] = [];
  for (let x = xa; x < xb + 0.01; x += 1.2)
    tela.push(k.segment([x, y, z + 0.4], [x, y, z + 5.6], P));
  out.push(L(tela.join(""), { tone: "faint" }));
  out.push(
    L(
      k.segment([xa, y, z + 6], [xb, y, z + 6], P) +
        k.segment([xa, y, z + 0.6], [xb, y, z + 0.6], P),
      { tone: "lo" },
    ),
  );
  const mouroes = [
    xa,
    ...Array.from(
      { length: Math.max(0, Math.floor((xb - xa) / 8) - 1) },
      (_, i) => xa + 8 * (i + 1),
    ),
    xb,
  ];
  for (const x of mouroes)
    out.push(
      S(
        k.slabOf(
          { x: x - 0.35, y: y - 0.35, w: 0.7, d: 0.7, r: 0 },
          z,
          6.6,
          P,
          1,
        ),
        { tone: "mid", crease: "none" },
      ),
    );
  return out.join("");
}

// ------------------------------------------------------------- pracinhas ---

function banco(x: number, y: number, z: number) {
  return [
    S(k.slabOf({ x: x - 3, y: y - 0.4, w: 0.6, d: 0.8, r: 0 }, z, 1.6, P, 1), {
      tone: "mid",
      crease: "none",
    }),
    S(
      k.slabOf({ x: x + 2.4, y: y - 0.4, w: 0.6, d: 0.8, r: 0 }, z, 1.6, P, 1),
      { tone: "mid", crease: "none" },
    ),
    S(
      k.slabOf(
        { x: x - 3.4, y: y - 1, w: 6.8, d: 2, r: 0.3 },
        z + 1.6,
        0.5,
        P,
        2,
      ),
      { tone: "mid" },
    ),
  ].join("");
}

function poste(x: number, y: number, z: number) {
  return (
    S(k.cylinder(x, y, 0.4, z, 9, P, 10), { tone: "mid", crease: "none" }) +
    S(k.cylinder(x, y, 1, z + 9, 0.8, P, 14, 0.3), { tone: "hi", crease: "lo" })
  );
}

/** Pracinha numa cabeceira da ponte: piso em quadrículas, bancos, árvores e postes. */
function pracinha(lado: 1 | -1) {
  const y0 = lado === -1 ? -42 : 16;
  const y1 = lado === -1 ? -16 : 42;
  const z = Z_MARGEM;
  const piso: Plan = { x: -26, y: y0, w: 52, d: y1 - y0, r: 0 };
  const linhas: string[] = [];
  for (let x = piso.x + 4; x < piso.x + piso.w; x += 4)
    linhas.push(k.lineOnTop([x, y0], [x, y1], z, P));
  for (let y = y0 + 4; y < y1; y += 4)
    linhas.push(k.lineOnTop([piso.x, y], [piso.x + piso.w, y], z, P));
  const out = [
    L(k.planOutline(piso, z, P, 1), { tone: "lo" }),
    L(linhas.join(""), { tone: "faint" }),
  ];
  // Do fundo para a frente: árvores e bancos nos cantos, postes junto à ponte.
  const yTras = lado === -1 ? y0 + 6 : y1 - 6;
  const yBeira = lado === -1 ? y1 - 4 : y0 + 4;
  const itens: { y: number; x: number; svg: string }[] = [
    { x: -19, y: yTras, svg: arvore(-19, yTras, z) },
    { x: 19, y: yTras, svg: arvore(19, yTras, z) },
    { x: -15, y: yBeira, svg: banco(-15, yBeira, z) },
    { x: 15, y: yBeira, svg: banco(15, yBeira, z) },
    { x: -8.5, y: yBeira, svg: poste(-8.5, yBeira, z) },
    { x: 8.5, y: yBeira, svg: poste(8.5, yBeira, z) },
  ];
  itens.sort(
    (a, b) => k.depthOf([a.x, a.y, 0], P) - k.depthOf([b.x, b.y, 0], P),
  );
  for (const i of itens) out.push(i.svg);
  return out.join("");
}

// ------------------------------------------------------------------ ponte ---

/** Guarda-corpo de um lado da ponte: montantes e o corrimão (aceso). */
function guardaCorpo(x: number) {
  const z = Z_PONTE;
  const montantes: string[] = [];
  for (let y = -Y_GRADE; y <= Y_GRADE + 0.01; y += Y_GRADE / 6)
    montantes.push(k.segment([x, y, z], [x, y, z + 5.6], P));
  return (
    L(montantes.join(""), { tone: "lit" }) +
    L(k.segment([x, -Y_GRADE, z + 0.6], [x, Y_GRADE, z + 0.6], P), {
      tone: "lit",
    }) +
    S(
      k.slabOf(
        { x: x - 0.3, y: -Y_GRADE - 0.3, w: 0.6, d: Y_GRADE * 2 + 0.6, r: 0.2 },
        z + 5.6,
        0.5,
        P,
        1,
      ),
      { tone: "hi", lit: true, crease: "none" },
    )
  );
}

/** Arco sob o tabuleiro, com os pendurais até a laje. */
function arco(x: number) {
  const pts: Point3[] = [];
  const fundo = Z_PONTE - TABULEIRO;
  const zArco = (y: number) => 2.4 + (fundo - 2.4) * (1 - (y / CANAL) ** 2);
  for (let y = -CANAL; y <= CANAL + 0.01; y += 1) pts.push([x, y, zArco(y)]);
  const pendurais: string[] = [];
  for (let y = -CANAL + 3.5; y < CANAL - 1; y += 3.5)
    pendurais.push(k.segment([x, y, zArco(y)], [x, y, fundo], P));
  return (
    L(pendurais.join(""), { tone: "lit" }) +
    L(k.pathOf(k.pointsAt(pts, P)), { tone: "lit", className: "arco" })
  );
}

/** A estrutura da ponte: arcos, tabuleiro com o piso rente à calçada e as vigas de borda. */
function ponteAtras() {
  const out: string[] = [];
  out.push(arco(-PONTE_W + 0.3), arco(PONTE_W - 0.3));
  // O piso é o mesmo da calçada: mesmo tom e as mesmas juntas, a cada 4
  // unidades, alinhadas com as quadrículas das pracinhas.
  const tabuleiro: Plan = {
    x: -PONTE_W,
    y: -PONTE_MEIO,
    w: PONTE_W * 2,
    d: PONTE_MEIO * 2,
    r: 0,
  };
  const juntas: string[] = [];
  for (let y = -PONTE_MEIO + 4; y < PONTE_MEIO; y += 4)
    juntas.push(k.lineOnTop([-PONTE_W, y], [PONTE_W, y], Z_PONTE, P));
  for (const x of [-2, 2])
    juntas.push(k.lineOnTop([x, -PONTE_MEIO], [x, PONTE_MEIO], Z_PONTE, P));
  out.push(
    S(k.slabOf(tabuleiro, Z_PONTE - TABULEIRO, TABULEIRO, P, 1), {
      tone: "mid",
      crease: "none",
    }),
  );
  out.push(L(juntas.join(""), { tone: "faint" }));
  // Vigas de borda: a estrutura acesa, rente ao piso.
  for (const x0 of [-PONTE_W, PONTE_W - 0.6]) {
    out.push(
      S(
        k.slabOf(
          { x: x0, y: -PONTE_MEIO, w: 0.6, d: PONTE_MEIO * 2, r: 0 },
          Z_PONTE - TABULEIRO - 0.4,
          TABULEIRO + 0.4,
          P,
          1,
        ),
        { tone: "hi", lit: true, crease: "none" },
      ),
    );
  }
  return out.join("");
}

/** Guarda-corpos: o de trás vem antes das pessoas na ponte; o da frente, depois. */
const guardaCorpoTras = () => guardaCorpo(-PONTE_W + 0.4);
const guardaCorpoFrente = () => guardaCorpo(PONTE_W - 0.4);

// ----------------------------------------------------------------- pessoas ---

/**
 * Silhuetas de representação arquitetônica: figuras chapadas, de frente para
 * o leitor, desenhadas em 100 unidades de altura (pés em 0) e escaladas para
 * 1,7 m no lugar. Quatro tipos: andando, de vestido, com bolsa e criança.
 */
const SILHUETAS = [
  // Andando.
  "M-4 -85L-9 -82L-13 -50L-9 -49L-6 -64L-7 -44L-15 -2L-10 0L-1 -36L8 0L14 -2L6 -44L6 -64L10 -49L13 -50L9 -82L4 -85Z",
  // De vestido.
  "M-3 -85L-8 -82L-11 -52L-8 -51L-6 -64L-13 -34L-6 -34L-6 0L-2 0L-2 -34L2 -34L2 0L6 0L6 -34L13 -34L6 -64L8 -51L11 -52L8 -82L3 -85Z",
  // Com bolsa no ombro.
  "M-4 -85L-9 -82L-11 -46L-7 -46L-6 -64L-6 -44L-8 0L-3 0L0 -36L3 0L8 0L6 -44L6 -64L8 -60L17 -58L17 -44L8 -46L9 -82L4 -85Z",
];
const CABECAS: [number, number, number][] = [
  [0, -93, 7.5],
  [0, -93, 7],
  [0, -93, 7.5],
];

export function pessoaSvg(variante: number) {
  const tipo = variante % 4;
  const crianca = tipo === 3;
  const [ox, oy] = at([0, 0, 0]);
  const escala =
    k.screenRise(crianca ? 2.2 : 3.4 + (variante % 3) * 0.15, P) / 100;
  const i = crianca ? 0 : tipo;
  const [cx, cy, r] = CABECAS[i];
  return `<g class="silhueta" transform="translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${escala.toFixed(4)})"><path d="${SILHUETAS[i]}"/><circle cx="${cx}" cy="${cy}" r="${r}"/></g>`;
}

export type Rota = {
  pontos: Point3[];
  comprimento: number;
  acumulado: number[];
};

function rota(pontos: [number, number][]): Rota {
  const pts: Point3[] = pontos.map(([x, y]) => [x, y, zEm(x, y)]);
  const acumulado = [0];
  for (let i = 1; i < pts.length; i++)
    acumulado.push(
      acumulado[i - 1] +
        Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]),
    );
  return {
    pontos: pts,
    comprimento: acumulado[acumulado.length - 1],
    acumulado,
  };
}

/** Altura do chão em (x, y): margem ou tabuleiro da ponte. */
export function zEm(_x: number, _y: number) {
  return Z_MARGEM;
}

/** Ponto da rota a uma distância d, indo e voltando (vai e vem). */
export function naRota(r: Rota, d: number): Point3 {
  if (r.comprimento < 0.01) return r.pontos[0];
  const ida =
    ((d % (2 * r.comprimento)) + 2 * r.comprimento) % (2 * r.comprimento);
  const t = ida <= r.comprimento ? ida : 2 * r.comprimento - ida;
  let i = 1;
  while (i < r.acumulado.length - 1 && r.acumulado[i] < t) i++;
  const a = r.pontos[i - 1];
  const b = r.pontos[i];
  const u =
    (t - r.acumulado[i - 1]) / (r.acumulado[i] - r.acumulado[i - 1] || 1);
  const x = a[0] + (b[0] - a[0]) * u;
  const y = a[1] + (b[1] - a[1]) * u;
  return [x, y, zEm(x, y)];
}

/**
 * Cada pessoa tem uma rota "antes" e uma "depois". Antes, todas ficam na sua
 * margem: andam pela calçada e algumas vão até a grade e voltam. Depois,
 * metade passa a atravessar a ponte para a outra margem.
 */
export const PESSOAS: {
  antes: Rota;
  depois: Rota;
  fase: number;
  ritmo: number;
}[] = (() => {
  const lista: { antes: Rota; depois: Rota; fase: number; ritmo: number }[] =
    [];
  const N = 42;
  for (let i = 0; i < N; i++) {
    const sorte = (n: number) => ruido(i * 3.7 + n, n * 1.9 + i * 0.3);
    const tras = i % 2 === 0;
    const lado = tras ? -1 : 1;
    // Um ponto qualquer na faixa de calçada e pracinha da margem (|y| de 19 a 39).
    const ponto = (n: number): [number, number] => [
      -60 + sorte(n) * 120,
      lado * (19 + sorte(n + 1) * 20),
    ];
    const tipo = sorte(0);
    let antes: Rota;
    if (tipo < 0.16) {
      // Parado, conversando: dois pontos quase iguais.
      const [px, py] = ponto(2);
      antes = rota([[px, py]]);
    } else if (tipo < 0.36) {
      // Vai até a grade, olha o córrego e volta.
      const [px, py] = ponto(2);
      antes = rota([
        [px, py],
        [px + (sorte(5) - 0.5) * 6, lado * (Y_GRADE + 1.6)],
        ponto(7),
      ]);
    } else {
      // Passeia pela calçada.
      antes = rota([ponto(2), ponto(4), ponto(6)]);
    }
    let depois = antes;
    if (tipo >= 0.16 && sorte(9) < 0.55) {
      // Atravessa: chega à cabeceira, cruza a ponte e segue pela outra margem.
      const xp = (sorte(11) - 0.5) * 7;
      const yIni = lado * (Y_GRADE + 2);
      const outro = (n: number): [number, number] => [
        -60 + sorte(n) * 120,
        -lado * (19 + sorte(n + 1) * 20),
      ];
      depois = rota([
        ponto(2),
        [xp, lado * 24],
        [xp, yIni],
        [xp, -yIni],
        [xp, -lado * 24],
        outro(13),
        outro(15),
      ]);
    }
    lista.push({
      antes,
      depois,
      fase: sorte(17) * 400,
      ritmo: 0.75 + sorte(19) * 0.5,
    });
  }
  // Moradores nas ruas entre as casas, nas duas margens (iguais antes e depois).
  for (let i = 0; i < 16; i++) {
    const sorte = (n: number) => ruido(i * 5.3 + n + 100, n * 2.1 + i * 0.7);
    const lado = i % 2 === 0 ? -1 : 1;
    const x = (sorte(1) - 0.5) * (RUA * 2 - 4);
    const fundo = lado * (48 + sorte(2) * 76);
    const meio = lado * (46 + sorte(3) * 40);
    const r =
      sorte(4) < 0.35
        ? rota([
            [x, fundo],
            [x + (sorte(5) - 0.5) * 3, lado * 30],
          ])
        : rota([
            [x, fundo],
            [x + (sorte(6) - 0.5) * 4, meio],
          ]);
    lista.push({
      antes: r,
      depois: r,
      fase: sorte(7) * 300,
      ritmo: 0.7 + sorte(8) * 0.5,
    });
  }
  return lista;
})();

/** Em que vaga a pessoa entra, para a ordem de pintura. */
export function vagaDe(x: number, y: number) {
  if (Math.abs(x) < PONTE_W && Math.abs(y) <= Y_GRADE + 0.5) return "ponte";
  if (Math.abs(x) < RUA && Math.abs(y) > 44) {
    const filas = y < 0 ? FILAS_TRAS : FILAS_FRENTE;
    const r = filas.findIndex(([de, ate]) => y >= de && y < ate);
    if (r >= 0) return `rua-${y < 0 ? "tras" : "frente"}-${r}`;
  }
  return y < 0 ? "tras" : "frente";
}

// --------------------------------------------------------------- montagem ---

/**
 * O desenho em ordem de pintura. Os grupos `data-antes` e `data-depois` o
 * componente esmaece conforme a rolagem; o `data-ponte` também desce para o
 * lugar. As pessoas entram nas vagas `data-pessoas`.
 */
export const CORPO = [
  base(),
  margem(Y_FUNDO, -CANAL, true),
  rua(Y_FUNDO + 2, -42),
  casarioDe(FILAS_TRAS, 1),
  calcada(-40, -16),
  `<g data-depois>${pracinha(-1)}</g>`,
  '<g data-pessoas="tras"></g>',
  `<g data-depois>${arvoresDaBeira(-1)}</g>`,
  grade(-Y_GRADE, X0 + 1, -VAO),
  `<g data-antes>${grade(-Y_GRADE, -VAO, VAO)}</g>`,
  grade(-Y_GRADE, VAO, X1 - 1),
  corrego(),
  // O tabuleiro vem antes do chão da margem da frente, que esconde a cabeça
  // dele: o piso da ponte emenda no da calçada sem borda.
  `<g data-ponte>${ponteAtras()}</g>`,
  margem(CANAL, Y_FRENTE, true),
  calcada(16, 40),
  rua(42, Y_FRENTE - 2),
  `<g data-depois>${pracinha(1)}</g>`,
  grade(Y_GRADE, X0 + 1, -VAO),
  `<g data-antes>${grade(Y_GRADE, -VAO, VAO)}</g>`,
  grade(Y_GRADE, VAO, X1 - 1),
  `<g data-ponte>${guardaCorpoTras()}<g data-pessoas="ponte"></g>${guardaCorpoFrente()}</g>`,
  `<g data-depois>${arvoresDaBeira(1)}</g>`,
  '<g data-pessoas="frente"></g>',
  casarioDe(FILAS_FRENTE, 11, true),
].join("");

export const translada = (p: Point3) => k.translateAlong(P, p);
