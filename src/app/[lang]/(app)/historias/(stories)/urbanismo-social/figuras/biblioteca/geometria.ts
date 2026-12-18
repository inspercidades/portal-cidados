import type {
  Flat,
  Plan,
  Plane,
  Point3,
  Projection,
} from "../../anatomia/iso-kit";
import * as k from "../../anatomia/iso-kit";
import { arvores } from "../comum/arvore";
import { casario, casasNoLote, ruido } from "../comum/casario";

/**
 * Parque Biblioteca España, antes e depois, no método da skill Anatomy: uma
 * base sobre pés e a encosta de Santo Domingo em lotes, com o casario das
 * Figs. 1 e 2, mais baixo e esparso, e mato logo abaixo da praça. No alto, na borda do
 * platô, uma plataforma cortada na encosta.
 *
 * Antes: a plataforma é um terreno vazio. Depois: ela vira praça, com
 * embasamentos, guarda-corpo e pessoas, e os três volumes facetados descem do
 * alto, um de cada vez, do fundo para a frente.
 *
 * Mundo: x e y no chão, z para cima; 1 unidade ≈ 0,5 m, como nas outras
 * figuras. O alto fica ao fundo (y negativo); o vale, perto do leitor. A ordem
 * de pintura percorre as fileiras de trás para a frente e, em cada fileira,
 * os lotes da esquerda para a direita. A plataforma ocupa três fileiras: entra
 * depois dos lotes da esquerda delas e antes dos da direita.
 */

export const LARGURA = 600;
export const ALTURA = 900;

const BASE: Plan = { x: -92, y: -150, w: 184, d: 300, r: 6 };
const BASE_H = 14;
const PE_H = 6;

// ------------------------------------------------------------------ grade ---

const FILA = 24;
const Y_FUNDO = -146;
const N_FILAS = 12;
const yDaFila = (r: number) => ({
  de: Y_FUNDO + FILA * r,
  ate: Y_FUNDO + FILA * (r + 1),
});

/** Colunas de lotes; entre -RUA e RUA, uma faixa estreita: rua no alto, mato abaixo da praça. */
const RUA = 8;
const COLUNAS = [-88, -62, -36, -RUA, RUA, 36, 62, 88];

/** A plataforma da biblioteca: fileiras 1 a 3, de x -62 a 62. */
const FILAS_PRACA = [1, 2, 3];
const PRACA: Plan = { x: -62, y: yDaFila(1).de, w: 124, d: FILA * 3, r: 0 };
const Z_PRACA = 88;

/** Perfil da encosta: suave no vale, mais íngreme no alto. */
function chao(y: number) {
  const t = Math.max(0, Math.min(1, (150 - y) / 300));
  return 6 + 110 * t ** 1.3;
}

const naPraca = (r: number, x0: number) =>
  FILAS_PRACA.includes(r) && x0 >= PRACA.x && x0 < PRACA.x + PRACA.w;

/** Altura do chão de uma célula (fileira r, coluna que começa em x0). */
function alturaDe(r: number, x0: number) {
  if (r < 0) return Infinity;
  if (r >= N_FILAS) return 0;
  if (naPraca(r, x0)) return Z_PRACA;
  const { de, ate } = yDaFila(r);
  const yc = (de + ate) / 2;
  if (x0 === -RUA) return Math.round(chao(yc));
  const i = COLUNAS.indexOf(x0);
  const xc = (x0 + COLUNAS[i + 1]) / 2;
  return Math.round(
    chao(yc) + 0.06 * (Math.abs(xc) - RUA) + (ruido(xc, r) - 0.5) * 6,
  );
}

// --------------------------------------------------------------- projeção ---

export const P: Projection = k.fitProjection(
  [
    ...k.boxCorners(BASE, -BASE_H - PE_H, 0),
    [BASE.x, BASE.y, 150],
    [BASE.x + BASE.w, BASE.y, 150],
  ],
  LARGURA,
  ALTURA,
  { pad: 12, azimuth: 72, elevation: 34 },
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

// ------------------------------------------------------------------ lotes ---

/**
 * Casas baixas: no máximo dois andares, e um só logo abaixo da praça, para
 * não taparem a vista.
 */
function tetoDeAndares(r: number, x0: number) {
  if (Math.abs(x0) <= 40 && r <= 5) return 1;
  return 2;
}

/**
 * Lotes de mato: a encosta logo abaixo da praça e da biblioteca é quase toda
 * verde, e a faixa do meio inteira (não há escadaria); no resto, um lote ou
 * outro.
 */
function verde(r: number, x0: number) {
  if (r < 4) return false;
  if (x0 === -RUA) return true;
  const i = COLUNAS.indexOf(x0);
  const xc = (x0 + COLUNAS[i + 1]) / 2;
  if (r <= 6 && Math.abs(xc) < 70) return true;
  if (r <= 8 && Math.abs(xc) < 40) return true;
  return ruido(x0 * 1.3, r * 2.7) < 0.2;
}

/** Altura de cada degrau de curva de nível. */
const DEGRAU = 1.6;

/**
 * Curvas de nível escalonadas num lote de mato: o chão sobe em degraus finos
 * em direção ao muro de trás, cada um com a borda da frente ondulada, como
 * numa maquete de curvas cortadas. A ondulação depende só de x e do degrau,
 * para as curvas de lotes vizinhos se encontrarem.
 */
function curvas(
  x0: number,
  x1: number,
  de: number,
  ate: number,
  h: number,
  atras: number,
) {
  const n = Math.max(
    0,
    Math.min(12, Math.floor(((Math.min(atras, h + 26) - h) * 0.8) / DEGRAU)),
  );
  const fundo = (ate - de) * 0.72;
  const borda = (x: number, i: number) =>
    ate -
    3 -
    (fundo * i) / (n + 1) +
    1.3 * Math.sin(x * 0.33 + i * 1.7) +
    0.8 * Math.sin(x * 0.12 + i * 0.6);
  const out: string[] = [];
  for (let i = 1; i <= n; i++) {
    const anel: Plane[] = [
      [x0, de],
      [x1, de],
    ];
    for (let x = x1; x >= x0 - 0.01; x -= 1.5)
      anel.push([x, Math.max(de + 1, Math.min(ate, borda(x, i)))]);
    out.push(
      S(k.extrude(anel, h + (i - 1) * DEGRAU, DEGRAU, P, { convex: false }), {
        tone: "mid",
        crease: "none",
      }),
    );
  }
  /** Chão em (x, y): o topo do degrau mais alto cuja borda fica à frente de y. */
  const zEm = (x: number, y: number) => {
    let z = h;
    for (let i = 1; i <= n; i++) if (y < borda(x, i)) z = h + i * DEGRAU;
    return z;
  };
  return { svg: out.join(""), zEm };
}

/** Modelo de árvore sorteado pelo lugar: copa, palmeira, esguia ou baixa e larga. */
function modeloEm(x: number, y: number) {
  const s = ruido(x * 0.91, y * 1.37);
  return s < 0.4 ? 0 : s < 0.55 ? 1 : s < 0.75 ? 2 : 3;
}

/** Árvores soltas, sem grelha, e o mato ralo de um trecho de chão, em ordem de profundidade. */
function vegetacao(
  x0: number,
  x1: number,
  de: number,
  ate: number,
  zEm: (x: number, y: number) => number,
  semente: number,
) {
  const pontos: Point3[] = [];
  for (let y = de + 4.5; y < ate - 2; y += 9) {
    for (let x = x0 + 4; x < x1 - 2; x += 9) {
      const s = ruido(x * 0.7 + semente, y * 0.3);
      if (s < 0.36) continue;
      const px = x + (ruido(x, y + semente) - 0.5) * 4;
      const py = y + (ruido(y, x - semente) - 0.5) * 4;
      pontos.push([px, py, zEm(px, py)]);
    }
  }
  pontos.sort((a, b) => k.depthOf(a, P) - k.depthOf(b, P));
  const mato: Flat[] = [];
  for (let i = 0; i < ((x1 - x0) * (ate - de)) / 30; i++) {
    const x = x0 + 1 + ruido(i + semente, 1.7) * (x1 - x0 - 2);
    const y = de + 1 + ruido(i - semente, 6.1) * (ate - de - 2);
    mato.push(at([x, y, zEm(x, y)]));
  }
  return (
    D(mato, { size: 0.35, tone: "faint" }) +
    pontos.map(([x, y, z]) => arvore(x, y, z, false, modeloEm(x, y))).join("")
  );
}

function lote(r: number, x0: number, x1: number) {
  const { de, ate } = yDaFila(r);
  const h = alturaDe(r, x0);
  const out = [
    S(k.slabOf({ x: x0, y: de, w: x1 - x0, d: ate - de, r: 0 }, 0, h, P, 1), {
      tone: "mid",
      crease: "none",
    }),
  ];
  out.push(
    muro(
      x0,
      x1,
      de,
      ate,
      h,
      alturaDe(r + 1, x0),
      x1 >= COLUNAS[COLUNAS.length - 1] ? -1 : alturaDe(r, x1),
    ),
  );
  if (verde(r, x0)) {
    const { svg, zEm } = curvas(x0, x1, de, ate, h, alturaDe(r - 1, x0));
    out.push(svg, vegetacao(x0, x1, de, ate, zEm, r * 13 + x0));
    return out.join("");
  }
  out.push(
    L(k.lineOnTop([x0, de + 2.4], [x1, de + 2.4], h, P), { tone: "faint" }),
  );
  // Menos denso: algumas casas do lote dão lugar a um quintal com uma árvore.
  casasNoLote({
    x0,
    x1,
    de,
    ate,
    z: h,
    r: r + 3,
    maxAndares: tetoDeAndares(r, x0),
  }).forEach((c, i) => {
    if (ruido(x0 + i * 3.1, r * 1.9) < 0.3) {
      const { x, y, w, d } = c.plano;
      out.push(arvore(x + w / 2, y + d / 2, h, false, modeloEm(x, y)));
    } else out.push(casa(c));
  });
  return out.join("");
}

/** A rua atrás da praça, no alto: o chão, o muro e as guias. */
function rua(r: number) {
  const { de, ate } = yDaFila(r);
  const h = alturaDe(r, -RUA);
  const out = [
    S(k.slabOf({ x: -RUA, y: de, w: RUA * 2, d: ate - de, r: 0 }, 0, h, P, 1), {
      tone: "mid",
      crease: "none",
    }),
  ];
  out.push(muro(-RUA, RUA, de, ate, h, alturaDe(r + 1, -RUA), Infinity));
  out.push(
    L(
      k.lineOnTop([-RUA + 1, de], [-RUA + 1, ate], h, P) +
        k.lineOnTop([RUA - 1, de], [RUA - 1, ate], h, P),
      { tone: "faint" },
    ),
  );
  return out.join("");
}

// ------------------------------------------------------------------ praça ---

/** O corte na encosta: o terreno da plataforma, igual antes e depois. */
function terrapleno() {
  const out = [
    S(k.slabOf(PRACA, 0, Z_PRACA, P, 1), { tone: "mid", crease: "none" }),
  ];
  out.push(
    muro(
      PRACA.x,
      PRACA.x + PRACA.w,
      PRACA.y,
      PRACA.y + PRACA.d,
      Z_PRACA,
      alturaDe(4, -RUA),
      Infinity,
    ),
  );
  return out.join("");
}

/** Antes: terreno vazio, com mato ralo e as trilhas de quem corta caminho. */
function terrenoVazio() {
  const mato: Flat[] = [];
  for (let i = 0; i < 160; i++) {
    const x = PRACA.x + 3 + ruido(i, 1.3) * (PRACA.w - 6);
    const y = PRACA.y + 3 + ruido(i, 7.1) * (PRACA.d - 6);
    mato.push(at([x, y, Z_PRACA]));
  }
  const trilha = k.onTop(
    [
      [-RUA + 2, PRACA.y + PRACA.d],
      [-4, -70],
      [8, -88],
      [2, -108],
      [-10, PRACA.y],
    ],
    Z_PRACA,
    P,
  );
  const atalho = k.onTop(
    [
      [8, -88],
      [34, -96],
      [PRACA.x + PRACA.w, -104],
    ],
    Z_PRACA,
    P,
  );
  return (
    D(mato, { size: 0.35, tone: "faint" }) +
    L(trilha + atalho, { tone: "faint", dashed: true })
  );
}

/** Depois: o piso da praça em placas. */
function pisoDaPraca() {
  const linhas: string[] = [];
  for (let x = PRACA.x + 6; x < PRACA.x + PRACA.w; x += 6)
    linhas.push(k.lineOnTop([x, PRACA.y], [x, PRACA.y + PRACA.d], Z_PRACA, P));
  for (let y = PRACA.y + 6; y < PRACA.y + PRACA.d; y += 6)
    linhas.push(k.lineOnTop([PRACA.x, y], [PRACA.x + PRACA.w, y], Z_PRACA, P));
  return (
    L(k.planOutline(k.insetPlan(PRACA, 1.2), Z_PRACA, P, 1), { tone: "lo" }) +
    L(linhas.join(""), { tone: "faint" })
  );
}

/** Guarda-corpo na borda da praça voltada para o vale. */
function guardaCorpo() {
  const y = PRACA.y + PRACA.d - 0.6;
  const z = Z_PRACA;
  const out: string[] = [];
  for (const [xa, xb] of [[PRACA.x + 1, PRACA.x + PRACA.w - 1]]) {
    const montantes: string[] = [];
    for (let x = xa; x <= xb + 0.01; x += 2)
      montantes.push(k.rise([x, y], z, z + 4.4, P));
    out.push(L(montantes.join(""), { tone: "lo" }));
    out.push(
      L(
        k.segment([xa, y, z + 4.4], [xb, y, z + 4.4], P) +
          k.segment([xa, y, z + 1.2], [xb, y, z + 1.2], P),
        { tone: "mid" },
      ),
    );
  }
  return out.join("");
}

// ---------------------------------------------------------------- volumes ---

/**
 * Um volume facetado é uma pilha de anéis com os mesmos vértices: a planta de
 * baixo, uma cintura mais larga a uns dois terços da altura e a cobertura,
 * menor e deslocada. As faces entre os anéis ficam inclinadas — abaixo da
 * cintura abrem para fora, acima dela dobram para dentro —, o que dá o
 * aspecto de rocha.
 */
type Volume = { aneis: Plane[][]; zs: number[]; centro: Plane; raio: number };

function volume(
  cx: number,
  cy: number,
  raio: number,
  altura: number,
  semente: number,
  z0: number,
): Volume {
  const sorte = (n: number) => ruido(semente * 3.3 + n, n * 1.7 + semente);
  const n = 5 + (sorte(0) > 0.55 ? 1 : 0);
  const giro = sorte(1) * Math.PI * 2;
  const angulos = Array.from(
    { length: n },
    (_, i) => giro + ((i + (sorte(10 + i) - 0.5) * 0.45) / n) * Math.PI * 2,
  );
  const anel = (
    escala: [number, number],
    desvio: number,
    deslocamento: Plane,
    chave: number,
  ): Plane[] =>
    angulos.map((a, i) => {
      const r = raio * (escala[0] + sorte(chave + i) * (escala[1] - escala[0]));
      return [
        cx + deslocamento[0] + Math.cos(a + desvio) * r,
        cy + deslocamento[1] + Math.sin(a + desvio) * r,
      ];
    });
  const lado = (n2: number) => (sorte(n2) - 0.5) * raio * 0.3;
  const cintura = 0.58 + sorte(4) * 0.14;
  return {
    aneis: [
      anel([0.84, 0.98], 0, [0, 0], 20),
      anel([1.02, 1.16], 0.07, [lado(5), lado(6)], 30),
      anel([0.62, 0.8], 0.16, [lado(7), lado(8)], 40),
    ],
    zs: [z0, z0 + altura * cintura, z0 + altura],
    centro: [cx, cy],
    raio,
  };
}

const sub = (a: Point3, b: Point3): Point3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const cruz = (a: Point3, b: Point3): Point3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const escalar = (a: Point3, b: Point3) =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mistura = (a: Point3, b: Point3, t: number): Point3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

function envoltoria(pontos: Flat[]): Flat[] {
  const p = [...pontos].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lado = (o: Flat, a: Flat, b: Flat) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const baixo: Flat[] = [];
  for (const q of p) {
    while (
      baixo.length >= 2 &&
      lado(baixo[baixo.length - 2], baixo[baixo.length - 1], q) <= 0
    )
      baixo.pop();
    baixo.push(q);
  }
  const cima: Flat[] = [];
  for (const q of [...p].reverse()) {
    while (
      cima.length >= 2 &&
      lado(cima[cima.length - 2], cima[cima.length - 1], q) <= 0
    )
      cima.pop();
    cima.push(q);
  }
  return [...baixo.slice(0, -1), ...cima.slice(0, -1)];
}

/** Os vértices do volume em 3D, anel por anel. */
const vertices = (v: Volume): Point3[][] =>
  v.aneis.map((anel, m) => anel.map(([x, y]) => [x, y, v.zs[m]] as Point3));

/**
 * As faces do volume no formato do kit: o preenchimento é a envoltória; cada
 * face voltada para o leitor cai num dos quatro tons conforme a luz (a mesma
 * luz das caixas do kit, pela direção horizontal da normal); o contorno é a
 * silhueta e os vincos são as arestas entre duas faces visíveis.
 */
function facesDoVolume(v: Volume): {
  paths: k.SolidPaths;
  visiveis: boolean[][];
} {
  const { sinA, cosA, sinE, cosE } = k.cameraOf(P);
  const olho: Point3 = [cosA * cosE, sinA * cosE, sinE];
  const [lx, ly] = [-sinA, cosA];
  const V = vertices(v);
  const n = v.aneis[0].length;
  const faixas = V.length - 1;
  const meio: Point3 = [v.centro[0], v.centro[1], (v.zs[0] + v.zs[faixas]) / 2];
  const sombras: string[][] = Array.from({ length: k.SHADES }, () => []);
  const vis: boolean[][] = [];
  for (let b = 0; b < faixas; b++) {
    vis.push([]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [B0, B1, T0, T1] = [V[b][i], V[b][j], V[b + 1][i], V[b + 1][j]];
      let normal = cruz(sub(B1, B0), sub(T0, B0));
      const centro = mistura(mistura(B0, B1, 0.5), mistura(T0, T1, 0.5), 0.5);
      if (escalar(normal, sub(centro, meio)) < 0)
        normal = [-normal[0], -normal[1], -normal[2]];
      const visivel = escalar(normal, olho) > 1e-9;
      vis[b].push(visivel);
      if (!visivel) continue;
      const h = Math.hypot(normal[0], normal[1]) || 1;
      const luz = ((normal[0] / h) * lx + (normal[1] / h) * ly + 1) / 2;
      // As faces que dobram para dentro, no alto, recebem mais luz do céu.
      const ceu = normal[2] > 0 ? 0.12 : 0;
      const tom = Math.min(
        k.SHADES - 1,
        Math.max(0, Math.floor((luz + ceu) * k.SHADES)),
      );
      sombras[tom].push(k.pathOf(k.pointsAt([T0, T1, B1, B0], P), true));
    }
  }
  const contorno: string[] = [];
  const vincos: string[] = [];
  const aresta = (a: boolean, b: boolean, d: string) => {
    if (a && b) vincos.push(d);
    else if (a || b) contorno.push(d);
  };
  for (let m = 0; m <= faixas; m++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      // Aresta horizontal do anel m: entre a face de baixo e a de cima (o
      // fundo nunca aparece; a cobertura, sempre).
      const embaixo = m > 0 ? vis[m - 1][i] : false;
      const emcima = m < faixas ? vis[m][i] : true;
      aresta(embaixo, emcima, k.segment(V[m][i], V[m][j], P));
    }
  }
  for (let b = 0; b < faixas; b++) {
    for (let i = 0; i < n; i++)
      aresta(
        vis[b][(i + n - 1) % n],
        vis[b][i],
        k.segment(V[b][i], V[b + 1][i], P),
      );
  }
  return {
    paths: {
      fill: k.pathOf(envoltoria(k.pointsAt(V.flat(), P)), true),
      outline: contorno.join(""),
      crease: vincos.join(""),
      top: k.pathOf(k.pointsAt(V[faixas], P), true),
      shades: sombras.map((s) => s.join("")),
    },
    visiveis: vis,
  };
}

/**
 * Janelas: pequenos vãos agrupados em manchas, como pixels, em uma ou duas
 * faces de baixo. Cada vão é um retângulo nas coordenadas da face (u ao longo
 * da aresta de baixo, w na altura).
 */
function janelas(v: Volume, visiveis: boolean[], semente: number) {
  const V = vertices(v);
  const n = v.aneis[0].length;
  const linhas: string[] = [];
  const faces = visiveis.map((vis, i) => (vis ? i : -1)).filter((i) => i >= 0);
  const escolhidas = faces
    .sort((a, b) => ruido(semente, a) - ruido(semente, b))
    .slice(0, 2);
  escolhidas.forEach((i, m) => {
    const j = (i + 1) % n;
    const [B0, B1, T0, T1] = [V[0][i], V[0][j], V[1][i], V[1][j]];
    const largura = Math.hypot(B1[0] - B0[0], B1[1] - B0[1]);
    const altura = v.zs[1] - v.zs[0];
    const no = (u: number, w: number) =>
      mistura(mistura(B0, B1, u), mistura(T0, T1, u), w);
    const du = 1.6 / largura;
    const dv = 2.6 / altura;
    const passoU = du + 1 / largura;
    const passoW = dv + 1.8 / altura;
    const u0 = 0.2 + ruido(semente + m, 3) * 0.35;
    const w0 = 0.3 + ruido(semente + m, 5) * 0.2;
    for (let c = 0; c < 4; c++) {
      for (let l = 0; l < 6; l++) {
        if (ruido(semente * 7 + c * 1.3 + m, l * 2.9) < 0.4) continue;
        const u = u0 + c * passoU;
        const w = w0 + l * passoW;
        if (u + du > 0.9 || w + dv > 0.92) continue;
        linhas.push(
          k.pathOf(
            k.pointsAt(
              [no(u, w), no(u + du, w), no(u + du, w + dv), no(u, w + dv)],
              P,
            ),
            true,
          ),
        );
      }
    }
  });
  return L(linhas.join(""), { tone: "lo", className: "janela" });
}

/** Cobertura: a platibanda (o contorno recuado), a claraboia e a casa de máquinas. */
function cobertura(v: Volume, semente: number) {
  const topo = v.aneis[v.aneis.length - 1];
  const z = v.zs[v.zs.length - 1];
  const n = topo.length;
  const [cx, cy] = topo.reduce(
    ([a, b], [x, y]) => [a + x / n, b + y / n],
    [0, 0],
  );
  const recuado: Plane[] = topo.map(([x, y]) => [
    cx + (x - cx) * 0.84,
    cy + (y - cy) * 0.84,
  ]);
  const out = [L(k.onTop(recuado, z, P, true), { tone: "faint" })];
  const claraboia: Plan = {
    x: cx - 4.5,
    y: cy - 4 + (ruido(semente, 9) - 0.5) * 2,
    w: 8,
    d: 6,
    r: 0,
  };
  out.push(S(k.slabOf(claraboia, z, 1, P, 1), { tone: "mid", crease: "none" }));
  const caixilhos: string[] = [];
  for (let x = claraboia.x + 1.6; x < claraboia.x + claraboia.w; x += 1.6)
    caixilhos.push(
      k.lineOnTop([x, claraboia.y], [x, claraboia.y + claraboia.d], z + 1, P),
    );
  out.push(L(caixilhos.join(""), { tone: "faint" }));
  out.push(
    S(k.slabOf({ x: cx + 0.6, y: cy + 3, w: 3.6, d: 3, r: 0 }, z, 2.4, P, 1), {
      tone: "mid",
      crease: "none",
    }),
  );
  return out.join("");
}

function volumeSvg(v: Volume, semente: number) {
  const { paths, visiveis } = facesDoVolume(v);
  return (
    S(paths, {
      tone: "hi",
      crease: "lo",
      className: "volume",
      inner: janelas(v, visiveis[0], semente),
    }) + cobertura(v, semente)
  );
}

/** Embasamento em dois degraus sob cada volume: a planta de baixo, ampliada. */
function embasamento(v: Volume) {
  const [cx, cy] = v.centro;
  const amplia = (f: number): Plane[] =>
    v.aneis[0].map(([x, y]) => [cx + (x - cx) * f, cy + (y - cy) * f]);
  return (
    S(k.extrude(amplia(1.24), Z_PRACA, 1.2, P), {
      tone: "mid",
      crease: "none",
    }) +
    S(k.extrude(amplia(1.12), Z_PRACA + 1.2, 1.2, P), {
      tone: "mid",
      crease: "none",
    })
  );
}

const Z_VOLUME = Z_PRACA + 2.4;

/** Os três volumes, do fundo para a frente: o do meio é o maior. */
export const VOLUMES: Volume[] = [
  volume(-34, -100, 16, 46, 3, Z_VOLUME),
  volume(4, -88, 18.5, 56, 8, Z_VOLUME),
  volume(38, -72, 14.5, 50, 13, Z_VOLUME),
];

// ----------------------------------------------------------------- pessoas ---

/** As silhuetas da Fig. 2: andando, de vestido e com bolsa. */
const SILHUETAS = [
  "M-4 -85L-9 -82L-13 -50L-9 -49L-6 -64L-7 -44L-15 -2L-10 0L-1 -36L8 0L14 -2L6 -44L6 -64L10 -49L13 -50L9 -82L4 -85Z",
  "M-3 -85L-8 -82L-11 -52L-8 -51L-6 -64L-13 -34L-6 -34L-6 0L-2 0L-2 -34L2 -34L2 0L6 0L6 -34L13 -34L6 -64L8 -51L11 -52L8 -82L3 -85Z",
  "M-4 -85L-9 -82L-11 -46L-7 -46L-6 -64L-6 -44L-8 0L-3 0L0 -36L3 0L8 0L6 -44L6 -64L8 -60L17 -58L17 -44L8 -46L9 -82L4 -85Z",
];

function pessoa(x: number, y: number, z: number, variante: number) {
  const tipo = variante % 4;
  const crianca = tipo === 3;
  const [ox, oy] = at([x, y, z]);
  const escala =
    k.screenRise(crianca ? 2.2 : 3.4 + (variante % 3) * 0.15, P) / 100;
  const i = crianca ? 0 : tipo;
  return `<g class="silhueta" transform="translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${escala.toFixed(4)})"><path d="${SILHUETAS[i]}"/><circle cx="0" cy="-93" r="7.2"/></g>`;
}

/** Pessoas na praça, fora dos volumes e dos embasamentos (só no depois). */
const NA_PRACA: Point3[] = (() => {
  const lista: Point3[] = [];
  for (let i = 0; lista.length < 34 && i < 400; i++) {
    const x = PRACA.x + 4 + ruido(i, 41.3) * (PRACA.w - 8);
    const y = PRACA.y + 4 + ruido(i, 17.9) * (PRACA.d - 8);
    if (
      VOLUMES.some(
        (v) => Math.hypot(x - v.centro[0], y - v.centro[1]) < v.raio * 1.45,
      )
    )
      continue;
    lista.push([x, y, Z_PRACA]);
  }
  return lista;
})();

/** Moradores na rua do alto (antes e depois). */
function moradoresDaRua(r: number) {
  const { de, ate } = yDaFila(r);
  const h = alturaDe(r, -RUA);
  const out: string[] = [];
  const quantos = Math.floor(ruido(r, 2.2) * 3);
  for (let i = 0; i < quantos; i++) {
    const x = (ruido(r * 3 + i, 5.5) - 0.5) * (RUA * 2 - 5);
    const y = ate - 3 - ruido(r + i, 8.8) * (ate - de - 14);
    out.push(pessoa(x, y, h, r + i * 2));
  }
  return out.join("");
}

// --------------------------------------------------------------- montagem ---

/**
 * A praça e os volumes, numa só peça em ordem de profundidade: embasamentos e
 * pessoas (depois) e cada volume num grupo `data-volume`, que o componente faz
 * descer para o lugar.
 */
function praca() {
  const itens: { d: number; svg: string }[] = [];
  VOLUMES.forEach((v, i) => {
    const d = k.depthOf([v.centro[0], v.centro[1], Z_PRACA], P);
    itens.push({ d: d - 0.01, svg: `<g data-depois>${embasamento(v)}</g>` });
    itens.push({
      d,
      svg: `<g data-volume="${i}">${volumeSvg(v, i * 5 + 2)}</g>`,
    });
  });
  NA_PRACA.forEach(([x, y, z], i) =>
    itens.push({
      d: k.depthOf([x, y, z], P),
      svg: `<g data-depois>${pessoa(x, y, z, i)}</g>`,
    }),
  );
  itens.sort((a, b) => a.d - b.d);
  return [
    terrapleno(),
    `<g data-antes>${terrenoVazio()}</g>`,
    `<g data-depois>${pisoDaPraca()}</g>`,
    ...itens.map((i) => i.svg),
    `<g data-depois>${guardaCorpo()}</g>`,
  ].join("");
}

function celula(r: number, x0: number, x1: number) {
  return x0 === -RUA && r === 0 ? rua(r) + moradoresDaRua(r) : lote(r, x0, x1);
}

function corpo() {
  const out = [base()];
  const ultimo = COLUNAS.length - 1;
  const celulas = (r: number, filtro: (x0: number) => boolean) => {
    for (let c = 0; c < ultimo; c++)
      if (filtro(COLUNAS[c])) out.push(celula(r, COLUNAS[c], COLUNAS[c + 1]));
  };
  celulas(0, () => true);
  for (const r of FILAS_PRACA) celulas(r, (x0) => x0 < PRACA.x);
  out.push(praca());
  for (const r of FILAS_PRACA) celulas(r, (x0) => x0 >= PRACA.x + PRACA.w);
  for (let r = FILAS_PRACA[FILAS_PRACA.length - 1] + 1; r < N_FILAS; r++)
    celulas(r, () => true);
  return out.join("");
}

export const CORPO = corpo();

export const translada = (p: Point3) => k.translateAlong(P, p);
