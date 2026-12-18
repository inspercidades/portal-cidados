import type { Plan, Point3, Projection } from "../../anatomia/iso-kit";
import * as k from "../../anatomia/iso-kit";
import { arvores } from "../comum/arvore";
import { type Casa, casario, ruido, type Telhado } from "../comum/casario";

/**
 * As escadas rolantes da Comuna 13, no método da skill Anatomy: um bloco de
 * encosta contínua, recortado como numa maquete, sobre uma base com pés. O
 * caminho das escadas sobe a encosta em zigue-zague, em lances retos de
 * ângulos diferentes, com patamares nas viradas; o terreno é escavado ao
 * longo dele (o fundo plano acompanha o lance e as margens viram taludes). Em
 * cada lance, duas escadas rolantes lado a lado, uma que sobe e outra que
 * desce, com vidros baixos, corrimão e muretas de concreto. As casas ficam
 * espalhadas pela encosta, cada lote num platô de arrimo.
 *
 * Mundo: x e y no chão, z para cima; 1 unidade ≈ 0,5 m. O alto fica ao fundo
 * (y negativo). Ordem de pintura: a base, o terreno (só as faces voltadas
 * para o leitor; a encosta é mais suave que a câmera, então não se cobre),
 * as curvas de nível, as faces cortadas do bloco e, por fim, todo o resto
 * (casas, pedaços de lance, patamares, árvores) por profundidade no chão.
 */

export const LARGURA = 600;
export const ALTURA = 900;

// ---------------------------------------------------------------- encosta ---

/** O bloco de encosta: de X0 a X1 e do fundo (Y0) à frente (Y1). */
const X0 = -48;
const X1 = 48;
const Y0 = -72;
const Y1 = 48;

/** A encosta sem o caminho: sobe para o fundo, com ondulações suaves. */
function encosta(x: number, y: number) {
  return (
    4 +
    0.55 * (Y1 - y) +
    2.4 * Math.sin(x * 0.08 + 0.6) +
    1.8 * Math.cos(y * 0.07 + x * 0.03)
  );
}

/** Os pontos de virada do caminho, de baixo para cima: em cada um, um patamar. */
const VIRADAS: [number, number][] = [
  [-10, 40],
  [14.6, 22.9],
  [-3.4, 1.4],
  [10.6, -22.9],
  [-15.4, -37.9],
  [5.8, -59.1],
];

/** Altura de cada patamar: a da encosta naquele ponto. */
const Z_PATAMAR = VIRADAS.map(([x, y]) => encosta(x, y));

/** Raio de cada patamar: os do meio, pequenos; o do começo e o do fim, praças amplas. */
const raioDoPatamar = (i: number) =>
  i === 0 || i === VIRADAS.length - 1 ? 13 : 6;
/** Quanto o lance começa para dentro do patamar. */
const RECUO = 4;

/** Meia largura do fundo do caminho e onde o talude termina. */
const FUNDO = 5.4;
const BORDA = 11;

export type Lance = {
  a: [number, number];
  d: [number, number];
  v: [number, number];
  L: number;
  z0: number;
  z1: number;
  pecas: number;
};

/** Os lances: começo, direção, normal (à esquerda), comprimento, alturas e em quantas peças se divide. */
export const LANCES: Lance[] = VIRADAS.slice(0, -1).map((p, i) => {
  const q = VIRADAS[i + 1];
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const n = Math.hypot(dx, dy);
  const d: [number, number] = [dx / n, dy / n];
  const L = n - 2 * RECUO;
  return {
    a: [p[0] + d[0] * RECUO, p[1] + d[1] * RECUO],
    d,
    v: [-d[1], d[0]],
    L,
    z0: Z_PATAMAR[i],
    z1: Z_PATAMAR[i + 1],
    pecas: Math.ceil(L / 4.5),
  };
});

/** Ponto do lance: u ao longo, off de lado, dz acima da linha do lance. */
export function noLance(l: Lance, u: number, off: number, dz = 0): Point3 {
  return [
    l.a[0] + l.d[0] * u + l.v[0] * off,
    l.a[1] + l.d[1] * u + l.v[1] * off,
    l.z0 + ((l.z1 - l.z0) * u) / l.L + dz,
  ];
}

const suave = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * O terreno com o caminho escavado: perto de um lance ou de um patamar, a
 * altura puxa para a do caminho (inteira até FUNDO, nada depois de BORDA).
 */
export function terreno(x: number, y: number) {
  let peso = 0;
  let alvo = 0;
  LANCES.forEach((l) => {
    const rx = x - l.a[0];
    const ry = y - l.a[1];
    // Distância ao segmento do lance (com as pontas), e a altura dele ali.
    const u = Math.max(0, Math.min(l.L, rx * l.d[0] + ry * l.d[1]));
    const w = suave(BORDA, FUNDO, Math.hypot(rx - l.d[0] * u, ry - l.d[1] * u));
    if (w > peso) {
      peso = w;
      alvo = l.z0 + ((l.z1 - l.z0) * u) / l.L;
    }
  });
  VIRADAS.forEach(([px, py], i) => {
    const r = raioDoPatamar(i);
    const w = suave(r + 6, r + 0.5, Math.hypot(x - px, y - py));
    if (w > peso) {
      peso = w;
      alvo = Z_PATAMAR[i];
    }
  });
  const z = encosta(x, y);
  return z + (alvo - z) * peso;
}

// --------------------------------------------------------------- projeção ---

const Z_TOPO = encosta(0, Y0) + 30;

/** O enquadramento: o caminho e as casas em volta; as bordas do bloco ficam além do painel. */
const RECORTE: Plan = { x: -36, y: Y0 + 4, w: 74, d: Y1 - Y0 - 4, r: 0 };

export const P: Projection = k.fitProjection(
  [
    ...k.boxCorners(RECORTE, 4, 4),
    [RECORTE.x, RECORTE.y, Z_TOPO - 10],
    [RECORTE.x + RECORTE.w, RECORTE.y, Z_TOPO - 10],
  ],
  LARGURA,
  ALTURA,
  { pad: 0, azimuth: 72, elevation: 34 },
);

// Pavimentos mais baixos que os das outras figuras: as casas daqui são térreas ou sobrados.
const { casa, face, at, S, L } = casario(P, { andar: 6.5 });
const arvore = arvores(P);
const cam = k.cameraOf(P);
const OLHO: Point3 = [cam.cosA * cam.cosE, cam.sinA * cam.cosE, cam.sinE];
/** Profundidade no chão (sem a altura): a ordem de pintura do que fica sobre o terreno. */
const fundoDe = (x: number, y: number) => x * cam.cosA + y * cam.sinA;

// ------------------------------------------------------------------- base ---

const BASE: Plan = {
  x: X0 - 4,
  y: Y0 - 4,
  w: X1 - X0 + 8,
  d: Y1 - Y0 + 8,
  r: 5,
};
const BASE_H = 10;
const PE_H = 6;

function base() {
  const out = [
    `<path class="iso-halo" d="${k.haloOf(BASE, -BASE_H - PE_H, BASE_H, P)}"/>`,
  ];
  const pes = k
    .corners(BASE, 18)
    .sort(
      (a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P),
    );
  for (const [x, y] of pes) {
    out.push(
      S(k.cylinder(x, y, 7, -BASE_H - PE_H, 1.6, P, 28), { tone: "lo" }),
    );
    out.push(
      S(k.cylinder(x, y, 5.4, -BASE_H - PE_H + 1.6, PE_H - 1.6, P, 28), {
        tone: "mid",
      }),
    );
  }
  out.push(S(k.slabOf(BASE, -BASE_H, BASE_H, P, 8, 1.4), { tone: "mid" }));
  return out.join("");
}

// ---------------------------------------------------------------- terreno ---

const PASSO = 2.4;
const NX = Math.round((X1 - X0) / PASSO);
const NY = Math.round((Y1 - Y0) / PASSO);
const xi = (i: number) => X0 + ((X1 - X0) * i) / NX;
const yj = (j: number) => Y0 + ((Y1 - Y0) * j) / NY;
/** Alturas da grade: com o caminho escavado (depois) e a encosta intacta (antes). */
const ALTURAS: number[][] = Array.from({ length: NX + 1 }, (_, i) =>
  Array.from({ length: NY + 1 }, (_, j) => terreno(xi(i), yj(j))),
);
const ALTURAS_ANTES: number[][] = Array.from({ length: NX + 1 }, (_, i) =>
  Array.from({ length: NY + 1 }, (_, j) => encosta(xi(i), yj(j))),
);

/**
 * A superfície do terreno em triângulos, cada um no tom da sua luz (o quase
 * plano fica no tom do topo). Só as faces voltadas para o leitor; as do
 * mesmo tom vão num caminho só, com um traço do mesmo tom para não abrir
 * frestas entre elas.
 */
function superficie(A: number[][]) {
  const tons: string[][] = [[], [], [], [], []];
  const tri = (p: Point3, q: Point3, r: Point3) => {
    const a: Point3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const b: Point3 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    let n: Point3 = [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    if (n[2] < 0) n = [-n[0], -n[1], -n[2]];
    const m = Math.hypot(...n);
    if (n[0] * OLHO[0] + n[1] * OLHO[1] + n[2] * OLHO[2] <= 0) return;
    const nz = n[2] / m;
    // Quase tudo no tom do topo; só as margens mais íngremes, um tom abaixo. A
    // forma da encosta fica por conta das curvas de nível.
    const tom = nz > 0.62 ? 4 : 3;
    tons[tom].push(k.pathOf(k.pointsAt([p, q, r], P), true));
  };
  for (let i = 0; i < NX; i++) {
    for (let j = 0; j < NY; j++) {
      const p00: Point3 = [xi(i), yj(j), A[i][j]];
      const p10: Point3 = [xi(i + 1), yj(j), A[i + 1][j]];
      const p01: Point3 = [xi(i), yj(j + 1), A[i][j + 1]];
      const p11: Point3 = [xi(i + 1), yj(j + 1), A[i + 1][j + 1]];
      tri(p00, p10, p11);
      tri(p00, p11, p01);
    }
  }
  const nomes = [
    'data-shade="0"',
    'data-shade="1"',
    'data-shade="2"',
    'data-shade="3"',
    "",
  ];
  return tons
    .map((d, t) =>
      d.length
        ? `<path class="${t === 4 ? "iso-top" : "iso-shade"} terreno" ${nomes[t]} d="${d.join("")}"/>`
        : "",
    )
    .join("");
}

/** Curvas de nível a cada 1,6 de altura, por quadrados (marching squares). */
function curvasDeNivel(A: number[][]) {
  const linhas: string[] = [];
  for (let i = 0; i < NX; i++) {
    for (let j = 0; j < NY; j++) {
      const c: Point3[] = [
        [xi(i), yj(j), A[i][j]],
        [xi(i + 1), yj(j), A[i + 1][j]],
        [xi(i + 1), yj(j + 1), A[i + 1][j + 1]],
        [xi(i), yj(j + 1), A[i][j + 1]],
      ];
      const zs = c.map((p) => p[2]);
      const lo = Math.ceil(Math.min(...zs) / 1.6) * 1.6;
      for (let z = lo; z < Math.max(...zs); z += 1.6) {
        const pts: Point3[] = [];
        for (let e = 0; e < 4; e++) {
          const [a, b] = [c[e], c[(e + 1) % 4]];
          if ((a[2] - z) * (b[2] - z) < 0) {
            const t = (z - a[2]) / (b[2] - a[2]);
            pts.push([
              a[0] + (b[0] - a[0]) * t,
              a[1] + (b[1] - a[1]) * t,
              z + 0.05,
            ]);
          }
        }
        if (pts.length >= 2)
          linhas.push(k.pathOf(k.pointsAt([pts[0], pts[1]], P)));
        if (pts.length === 4)
          linhas.push(k.pathOf(k.pointsAt([pts[2], pts[3]], P)));
      }
    }
  }
  return L(linhas.join(""), { tone: "faint", className: "curva-nivel" });
}

/** As faces cortadas do bloco: a da frente e a da direita, com o perfil do terreno por cima. */
function cortes(A: number[][]) {
  const frente: Point3[] = [
    [X0, Y1, 0],
    [X1, Y1, 0],
  ];
  for (let i = NX; i >= 0; i--) frente.push([xi(i), Y1, A[i][NY]]);
  const direita: Point3[] = [
    [X1, Y0, 0],
    [X1, Y1, 0],
  ];
  for (let j = NY; j >= 0; j--) direita.push([X1, yj(j), A[NX][j]]);
  return face(direita, 2) + face(frente, 1);
}

// ---------------------------------------------------------------- escadas ---

/** Corte do lance, de lado (off em relação ao eixo): vidros, esteiras e muretas. */
const VIDRO_DENTRO = 0.7;
const VIDRO_FORA = 3.7;
const ESTEIRA = [0.9, 3.5];
const MURETA = [4.1, 5.0];
const VIDRO_H = 1.9;
const MURETA_H = 2.2;
const PONTA = 0.95;

/** Lado do lance mais perto do leitor (+1, o da normal; -1, o oposto). */
const ladoPerto = (l: Lance) =>
  l.v[0] * cam.cosA + l.v[1] * cam.sinA > 0 ? 1 : -1;

/** As escadas de um lance: a 0 sobe, a 1 desce; a 0 fica do lado da normal. */
const ladoDaEscada = (e: 0 | 1) => (e === 0 ? 1 : -1);

/**
 * Uma caixa de oito vértices (quatro de baixo, quatro de cima, na mesma
 * ordem): só as faces voltadas para o leitor, cada uma no tom da sua luz, e
 * o contorno delas. As faces de `pontas` (1: a de b1-b2; 3: a de b3-b0) são
 * emendas com o pedaço vizinho: não são desenhadas, e as arestas delas
 * também não, para a peça parecer contínua.
 */
function caixa(
  b: Point3[],
  t: Point3[],
  classe?: string,
  pontas: number[] = [],
) {
  const faces: { pts: Point3[]; idx: number[]; topo?: boolean }[] = [
    { pts: t, idx: [4, 5, 6, 7], topo: true },
  ];
  for (let i = 0; i < 4; i++)
    if (!pontas.includes(i))
      faces.push({
        pts: [b[i], b[(i + 1) % 4], t[(i + 1) % 4], t[i]],
        idx: [i, (i + 1) % 4, 4 + ((i + 1) % 4), 4 + i],
      });
  const centro: Point3 = [0, 1, 2].map(
    (c) => [...b, ...t].reduce((s, p) => s + p[c], 0) / 8,
  ) as Point3;
  const todos = [...b, ...t];
  const emenda = new Set(
    pontas.flatMap((i) => [i, (i + 1) % 4, 4 + i, 4 + ((i + 1) % 4)]),
  );
  const pinturas: string[] = [];
  const arestas = new Map<string, [number, number]>();
  const [lx, ly] = [-cam.sinA, cam.cosA];
  for (const f of faces) {
    const [p, q, r] = f.pts;
    const a: Point3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const c: Point3 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    let n: Point3 = [
      a[1] * c[2] - a[2] * c[1],
      a[2] * c[0] - a[0] * c[2],
      a[0] * c[1] - a[1] * c[0],
    ];
    const m: Point3 = [0, 1, 2].map(
      (i) => f.pts.reduce((s, pt) => s + pt[i], 0) / 4 - centro[i],
    ) as Point3;
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = [-n[0], -n[1], -n[2]];
    if (n[0] * OLHO[0] + n[1] * OLHO[1] + n[2] * OLHO[2] <= 1e-9) continue;
    const d = k.pathOf(k.pointsAt(f.pts, P), true);
    if (f.topo)
      pinturas.push(
        `<path class="iso-fill" d="${d}"/><path class="iso-top" d="${d}"/>`,
      );
    else {
      const h = Math.hypot(n[0], n[1]) || 1;
      const tom = Math.min(
        3,
        Math.max(
          0,
          Math.floor((((n[0] / h) * lx + (n[1] / h) * ly + 1) / 2) * 4),
        ),
      );
      pinturas.push(
        `<path class="iso-fill" d="${d}"/><path class="iso-shade" data-shade="${tom}" d="${d}"/>`,
      );
    }
    for (let e = 0; e < 4; e++) {
      const [x, y] = [f.idx[e], f.idx[(e + 1) % 4]];
      if (
        emenda.has(x) &&
        emenda.has(y) &&
        pontas.some(
          (i) =>
            [i, (i + 1) % 4, 4 + i, 4 + ((i + 1) % 4)].includes(x) &&
            [i, (i + 1) % 4, 4 + i, 4 + ((i + 1) % 4)].includes(y),
        )
      )
        continue;
      arestas.set([Math.min(x, y), Math.max(x, y)].join("-"), [x, y]);
    }
  }
  const linhas = [...arestas.values()]
    .map(([x, y]) => k.segment(todos[x], todos[y], P))
    .join("");
  return `<g class="iso-solid${classe ? ` ${classe}` : ""}">${pinturas.join("")}${L(linhas, { tone: "mid" })}</g>`;
}

/** Uma faixa ao longo do lance, de u0 a u1, entre os offsets o0 e o1, de dz0 a dz1. */
function faixaDoLance(
  l: Lance,
  u0: number,
  u1: number,
  o0: number,
  o1: number,
  dz0: number,
  dz1: number,
  classe?: string,
) {
  const b = [
    noLance(l, u0, o0, dz0),
    noLance(l, u1, o0, dz0),
    noLance(l, u1, o1, dz0),
    noLance(l, u0, o1, dz0),
  ];
  const t = [
    noLance(l, u0, o0, dz1),
    noLance(l, u1, o0, dz1),
    noLance(l, u1, o1, dz1),
    noLance(l, u0, o1, dz1),
  ];
  // As pontas entre dois pedaços não aparecem (o pedaço vizinho continua a peça);
  // as da esteira nunca aparecem: ela entra rente ao piso do patamar.
  const pontas =
    classe === "esteira"
      ? [1, 3]
      : [...(u1 < l.L - 0.01 ? [1] : []), ...(u0 > 0.01 ? [3] : [])];
  return caixa(b, t, classe, pontas);
}

/**
 * Um pedaço de vidro lateral, de u0 a u1, no offset dado: o painel, a borda
 * de baixo e o corrimão por cima; nas pontas do lance, a meia-lua.
 */
function vidro(l: Lance, u0: number, u1: number, off: number) {
  const zb = 0.3;
  const zt = 0.3 + VIDRO_H;
  const arco = (u: number, sentido: 1 | -1) => {
    const pts: Point3[] = [];
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI / 2 - (Math.PI * i) / 10;
      pts.push(
        noLance(
          l,
          u + sentido * Math.cos(a) * PONTA,
          off,
          zt - PONTA + Math.sin(a) * PONTA,
        ),
      );
    }
    return pts;
  };
  const inicio = u0 <= 0.01;
  const fim = u1 >= l.L - 0.01;
  const a = inicio ? PONTA : u0;
  const b = fim ? l.L - PONTA : u1;
  const topo = [noLance(l, a, off, zt), noLance(l, b, off, zt)];
  const direita = fim ? arco(b, 1) : [noLance(l, b, off, zb)];
  const esquerda = inicio ? arco(a, -1).reverse() : [noLance(l, a, off, zb)];
  const painel = [
    ...topo,
    ...direita,
    noLance(l, b, off, zb),
    noLance(l, a, off, zb),
    ...esquerda,
  ];
  const corrimao = [
    ...(inicio ? arco(a, -1).reverse().slice(0, 6).reverse() : []),
    ...topo,
    ...(fim ? arco(b, 1).slice(0, 6) : []),
  ];
  return (
    `<path class="vidro-painel" d="${k.pathOf(k.pointsAt(painel, P), true)}"/>` +
    L(
      k.pathOf(k.pointsAt([noLance(l, a, off, zb), noLance(l, b, off, zb)], P)),
      { tone: "lo" },
    ) +
    L(k.pathOf(k.pointsAt(corrimao, P)), { tone: "hi", className: "corrimao" })
  );
}

/** Espaço entre degraus, ao longo do lance. */
export const DEGRAU = 1.1;

/** Os degraus da escada e no pedaço j do lance i, na fase dada: linhas de lado a lado da esteira. */
export function degrausEm(i: number, j: number, e: 0 | 1, fase: number) {
  const l = LANCES[i];
  const s = ladoDaEscada(e);
  const [u0, u1] = [(l.L * j) / l.pecas, (l.L * (j + 1)) / l.pecas];
  const rumo = e === 0 ? 1 : -1;
  const desloca = (((rumo * fase) % DEGRAU) + DEGRAU) % DEGRAU;
  const linhas: string[] = [];
  for (
    let u = Math.ceil((u0 - desloca) / DEGRAU) * DEGRAU + desloca;
    u < u1;
    u += DEGRAU
  ) {
    linhas.push(
      k.pathOf(
        k.pointsAt(
          [
            noLance(l, u, s * ESTEIRA[0], 0.32),
            noLance(l, u, s * ESTEIRA[1], 0.32),
          ],
          P,
        ),
      ),
    );
  }
  return linhas.join("");
}

/**
 * Um pedaço do lance, do lado de longe para o de perto: a mureta de longe, a
 * escada de longe (vidro de fora, esteira, degraus, vaga das pessoas, vidro
 * de dentro), a escada de perto (vidro de dentro, esteira, degraus, vaga,
 * vidro de fora) e a mureta de perto.
 */
function pedaco(i: number, j: number) {
  const l = LANCES[i];
  const [u0, u1] = [(l.L * j) / l.pecas, (l.L * (j + 1)) / l.pecas];
  const perto = ladoPerto(l);
  const out: string[] = [];
  const mureta = (s: number) =>
    faixaDoLance(l, u0, u1, s * MURETA[0], s * MURETA[1], -1, MURETA_H);
  out.push(mureta(-perto));
  for (const s of [-perto, perto]) {
    const e: 0 | 1 = s === ladoDaEscada(0) ? 0 : 1;
    const [vLonge, vPerto] =
      s === -perto ? [VIDRO_FORA, VIDRO_DENTRO] : [VIDRO_DENTRO, VIDRO_FORA];
    out.push(vidro(l, u0, u1, s * vLonge));
    out.push(
      faixaDoLance(
        l,
        u0,
        u1,
        s * ESTEIRA[0],
        s * ESTEIRA[1],
        -0.4,
        0.3,
        "esteira",
      ),
    );
    out.push(
      `<path class="iso-line degraus" data-tone="lo" data-degraus="${i}-${j}-${e}" d="${degrausEm(i, j, e, 0)}"/>`,
    );
    out.push(`<g data-pessoas="p-${i}-${j}-${e}"></g>`);
    out.push(vidro(l, u0, u1, s * vPerto));
  }
  out.push(mureta(perto));
  return out.join("");
}

/** Um patamar: a placa de concreto, polígono irregular, rente ao terreno, com as juntas em quadrícula. */
function patamar(i: number) {
  const [px, py] = VIRADAS[i];
  const r = raioDoPatamar(i);
  const z = Z_PATAMAR[i] + 0.12;
  const lados = r > 8 ? 11 : 7;
  const pts: Point3[] = [];
  for (let a = 0; a < lados; a++) {
    const ang = (a / lados) * Math.PI * 2 + ruido(i, 3);
    pts.push([
      px + Math.cos(ang) * r * (0.9 + ruido(i, a) * 0.2),
      py + Math.sin(ang) * r * (0.9 + ruido(i, a) * 0.2),
      z,
    ]);
  }
  const juntas: string[] = [];
  for (let d = -r + 1.2; d < r - 1; d += 2.4) {
    const meia = Math.sqrt(Math.max(0, r * r - d * d)) * 0.82;
    juntas.push(
      k.pathOf(
        k.pointsAt(
          [
            [px + d, py - meia, z],
            [px + d, py + meia, z],
          ],
          P,
        ),
      ),
    );
    juntas.push(
      k.pathOf(
        k.pointsAt(
          [
            [px - meia, py + d, z],
            [px + meia, py + d, z],
          ],
          P,
        ),
      ),
    );
  }
  return face(pts, "top") + L(juntas.join(""), { tone: "faint" });
}

/** Poste de luz das praças: haste fina e a luminária. */
function poste(x: number, y: number, z: number) {
  return (
    S(k.cylinder(x, y, 0.3, z, 7, P, 10), { tone: "mid", crease: "none" }) +
    S(k.cylinder(x, y, 0.8, z + 7, 0.6, P, 12, 0.2), {
      tone: "hi",
      crease: "lo",
    })
  );
}

// ------------------------------------------------------------ casas e mato ---

/** Quanto o ponto (x, y) está longe do que o caminho ocupa: negativo, dentro dele (calha, taludes ou praças). */
function folgaDoCaminho(x: number, y: number) {
  let m = Infinity;
  for (const l of LANCES) {
    const rx = x - l.a[0];
    const ry = y - l.a[1];
    const u = Math.max(0, Math.min(l.L, rx * l.d[0] + ry * l.d[1]));
    m = Math.min(
      m,
      Math.hypot(rx - l.d[0] * u, ry - l.d[1] * u) - (BORDA - 3.5),
    );
  }
  VIRADAS.forEach(
    ([px, py], i) =>
      (m = Math.min(m, Math.hypot(x - px, y - py) - raioDoPatamar(i) - 1)),
  );
  return m;
}

type Item = { d: number; svg: string };

/**
 * O casario: fileiras de casas coladas umas nas outras, ao longo das curvas
 * da encosta, como no morro de verdade. Cada fileira tem a sua profundidade;
 * em cada uma, as casas vêm lado a lado, com larguras sorteadas, e de vez em
 * quando um beco ou um quintal com árvore. Cada casa assenta direto no
 * terreno, na cota mais baixa do seu chão, então as vizinhas ficam em
 * alturas diferentes e o casario desce em degraus. Térreas e sobrados (no
 * máximo dois pavimentos), de telhado, de laje com platibanda ou em obra,
 * rebocadas ou de tijolo, algumas com varanda, terraço ou comércio embaixo.
 */
function casas(): { itens: Item[]; ocupados: Plan[] } {
  const itens: Item[] = [];
  const ocupados: Plan[] = [];
  let y = Y0 + 1;
  for (let fileira = 0; y < Y1 - 7; fileira++) {
    const sf = (m: number) => ruido(fileira * 3.7 + m, m * 0.9);
    const fundo = 7.5 + sf(1) * 2.5;
    let x = X0 + 0.5 + sf(2) * 3;
    for (let n = 0; x < X1 - 4; n++) {
      const s = (m: number) =>
        ruido(fileira * 7.1 + n * 1.3 + m, n * 0.7 + m * 1.9);
      const w = 6 + s(1) * 5;
      const d = fundo - s(2) * 2;
      if (x + w > X1 - 0.5) break;
      const pts: [number, number][] = [
        [x, y],
        [x + w, y],
        [x + w, y + d],
        [x, y + d],
        [x + w / 2, y + d / 2],
      ];
      if (Math.min(...pts.map(([px, py]) => folgaDoCaminho(px, py))) < 0) {
        x += 2;
        continue;
      }
      const zs = pts.map(([px, py]) => terreno(px, py));
      const centro = fundoDe(x + w / 2, y + d / 2);
      if (s(3) < 0.1) {
        // Beco: um vão estreito entre as casas.
        x += 1.6;
        continue;
      }
      if (s(3) < 0.18) {
        // Quintal com árvore.
        itens.push({
          d: centro,
          svg: arvore(
            x + w / 2,
            y + d / 2,
            zs[4],
            false,
            s(4) < 0.4 ? 0 : s(4) < 0.7 ? 2 : 3,
          ),
        });
        x += w;
        continue;
      }
      const t = s(5);
      const sobrado = t > 0.5;
      const telhado: Telhado = sobrado
        ? t < 0.72
          ? "laje"
          : t < 0.84
            ? "ferros"
            : t < 0.92
              ? "duasAguas"
              : "umaAgua"
        : t < 0.22
          ? "duasAguas"
          : t < 0.36
            ? "umaAgua"
            : t < 0.44
              ? "ferros"
              : "laje";
      const c: Casa = {
        plano: { x, y, w, d, r: 0 },
        z: Math.min(...zs) - 0.3,
        andares: sobrado ? 2 : 1,
        recuo: sobrado && telhado === "laje" && s(6) > 0.65,
        balanco: sobrado && s(7) > 0.8,
        telhado,
        caixa: false,
        antena: false,
        tijolo: s(8) > 0.45,
        varanda: sobrado && s(9) > 0.6 ? 1 : -1,
        comercio: sobrado && w > 7.5 && s(10) > 0.7,
        plantas: false,
      };
      ocupados.push(c.plano);
      itens.push({ d: centro, svg: casa(c) });
      x += w;
    }
    y += fundo + 1.4;
  }
  return { itens, ocupados };
}

/** Árvores soltas pelos espaços que sobram entre as casas e o caminho. */
function arvoresSoltas(ocupados: Plan[]): Item[] {
  const itens: Item[] = [];
  for (let y = Y0 + 3; y < Y1 - 3; y += 4.5) {
    for (let x = X0 + 3; x < X1 - 3; x += 4.5) {
      const px = x + (ruido(x, y) - 0.5) * 3;
      const py = y + (ruido(y, x) - 0.5) * 3;
      if (ruido(px * 0.3, py * 0.7) < 0.72) continue;
      // Fora dos taludes e longe das escadas, para não cobri-las.
      if (folgaDoCaminho(px, py) < 3) continue;
      if (
        ocupados.some(
          (o) =>
            px > o.x - 1.2 &&
            px < o.x + o.w + 1.2 &&
            py > o.y - 1.2 &&
            py < o.y + o.d + 2.5,
        )
      )
        continue;
      itens.push({
        d: fundoDe(px, py),
        svg: arvore(
          px,
          py,
          terreno(px, py),
          false,
          ruido(px, py) < 0.35 ? 0 : ruido(px, py) < 0.7 ? 2 : 3,
        ),
      });
    }
  }
  return itens;
}

/** Árvores nas margens do caminho, no alto dos taludes, só do lado de trás de cada lance (do outro, cobririam as escadas). */
function arvoresDosTaludes(): Item[] {
  const itens: Item[] = [];
  LANCES.forEach((l, i) => {
    for (let u = 3; u < l.L - 2; u += 8 + ruido(i, u) * 5) {
      for (const s of [-ladoPerto(l)]) {
        if (ruido(u * 1.7 + s, i) < 0.35) continue;
        const off = s * (BORDA - 1.5 + ruido(u, s + i) * 1.5);
        const [x, y] = [
          l.a[0] + l.d[0] * u + l.v[0] * off,
          l.a[1] + l.d[1] * u + l.v[1] * off,
        ];
        // Longe dos outros lances também: uma árvore à frente de outro lance o cobriria.
        const pertoDeOutro = LANCES.some((o, k2) => {
          if (k2 === i) return false;
          const [rx, ry] = [x - o.a[0], y - o.a[1]];
          const uu = Math.max(0, Math.min(o.L, rx * o.d[0] + ry * o.d[1]));
          return Math.hypot(rx - o.d[0] * uu, ry - o.d[1] * uu) < BORDA + 6;
        });
        if (pertoDeOutro) continue;
        itens.push({
          d: fundoDe(x, y),
          svg: arvore(
            x,
            y,
            terreno(x, y),
            false,
            ruido(x, y) < 0.35 ? 0 : ruido(x, y) < 0.7 ? 2 : 3,
          ),
        });
      }
    }
  });
  return itens;
}

/** As praças do começo e do fim: postes na borda e a vaga das pessoas que ficam por ali. */
function pracas(): Item[] {
  const itens: Item[] = [];
  VIRADAS.forEach(([px, py], i) => {
    const r = raioDoPatamar(i);
    // A vaga das pessoas do patamar entra pela frente dele, depois das pontas dos lances.
    itens.push({
      d: fundoDe(px, py) + r + 4,
      svg: `<g data-pessoas="l-${i}"></g>`,
    });
    if (r < 8) return;
    for (let a = 0; a < 4; a++) {
      const ang = (a / 4) * Math.PI * 2 + 0.5;
      const [x, y] = [
        px + Math.cos(ang) * (r - 1.5),
        py + Math.sin(ang) * (r - 1.5),
      ];
      itens.push({
        d: fundoDe(x, y),
        svg: `<g data-praca>${poste(x, y, Z_PATAMAR[i] + 0.12)}</g>`,
      });
    }
  });
  return itens;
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
 * Um trecho de caminho. Na escada (`lance` ≥ 0) a pessoa vai com os degraus
 * e a vaga depende do pedaço do lance; no patamar, a vaga é a dele.
 */
export type Trecho = {
  de: Point3;
  ate: Point3;
  comprimento: number;
  lance: number;
  escada: 0 | 1;
  patamar: number;
  u0: number;
  u1: number;
};

const trechoNoLance = (i: number, e: 0 | 1, subindo: boolean): Trecho => {
  const l = LANCES[i];
  const off = (ladoDaEscada(e) * (ESTEIRA[0] + ESTEIRA[1])) / 2;
  const [u0, u1] = subindo ? [0, l.L] : [l.L, 0];
  return {
    de: noLance(l, u0, off, 0.3),
    ate: noLance(l, u1, off, 0.3),
    comprimento: l.L,
    lance: i,
    escada: e,
    patamar: -1,
    u0,
    u1,
  };
};

const trechoNoPatamar = (i: number, de: Point3, ate: Point3): Trecho => ({
  de,
  ate,
  comprimento: Math.hypot(ate[0] - de[0], ate[1] - de[1]),
  lance: -1,
  escada: 0,
  patamar: i,
  u0: 0,
  u1: 0,
});

/** A subida: em cada patamar, da saída de um lance à entrada do seguinte; nos lances, pela escada que sobe. */
export const SUBIDA: Trecho[] = (() => {
  const t: Trecho[] = [];
  LANCES.forEach((_, i) => {
    const entrada = trechoNoLance(i, 0, true);
    const chegada: Point3 =
      i === 0
        ? [VIRADAS[0][0] - 3, VIRADAS[0][1] + 3, Z_PATAMAR[0] + 0.12]
        : t[t.length - 1].ate;
    t.push(trechoNoPatamar(i, chegada, entrada.de));
    t.push(entrada);
  });
  const ultimo = VIRADAS.length - 1;
  t.push(
    trechoNoPatamar(ultimo, t[t.length - 1].ate, [
      VIRADAS[ultimo][0] + 2,
      VIRADAS[ultimo][1] - 3,
      Z_PATAMAR[ultimo] + 0.12,
    ]),
  );
  return t;
})();

/** A descida: o mesmo caminho ao contrário, pela escada que desce. */
export const DESCIDA: Trecho[] = (() => {
  const t: Trecho[] = [];
  const ultimo = VIRADAS.length - 1;
  for (let i = LANCES.length - 1; i >= 0; i--) {
    const entrada = trechoNoLance(i, 1, false);
    const chegada: Point3 =
      i === LANCES.length - 1
        ? [
            VIRADAS[ultimo][0] - 2,
            VIRADAS[ultimo][1] - 3,
            Z_PATAMAR[ultimo] + 0.12,
          ]
        : t[t.length - 1].ate;
    t.push(trechoNoPatamar(i + 1, chegada, entrada.de));
    t.push(entrada);
  }
  t.push(
    trechoNoPatamar(0, t[t.length - 1].ate, [
      VIRADAS[0][0] + 3,
      VIRADAS[0][1] + 3,
      Z_PATAMAR[0] + 0.12,
    ]),
  );
  return t;
})();

/**
 * Quem fica nas praças do começo e do fim: gente parada conversando e gente
 * indo e vindo por um trecho curto. Cada um tem dois pontos (iguais para
 * quem está parado), uma fase e um ritmo.
 */
export const NA_PRACA: {
  patamar: number;
  a: Point3;
  b: Point3;
  fase: number;
  ritmo: number;
}[] = (() => {
  const lista: {
    patamar: number;
    a: Point3;
    b: Point3;
    fase: number;
    ritmo: number;
  }[] = [];
  for (const i of [0, VIRADAS.length - 1]) {
    const [px, py] = VIRADAS[i];
    const r = raioDoPatamar(i) * 0.8;
    const z = Z_PATAMAR[i] + 0.12;
    const ponto = (n: number): Point3 => {
      const ang = ruido(n, i * 3.1) * Math.PI * 2;
      const dist = Math.sqrt(ruido(i * 1.7, n)) * r;
      return [px + Math.cos(ang) * dist, py + Math.sin(ang) * dist, z];
    };
    for (let n = 0; n < 16; n++) {
      const a = ponto(n * 2 + 1);
      const parado = ruido(n, i + 9) < 0.45;
      lista.push({
        patamar: i,
        a,
        b: parado ? a : ponto(n * 2 + 2),
        fase: ruido(n, i) * 50,
        ritmo: 0.6 + ruido(i, n + 4) * 0.5,
      });
    }
  }
  return lista;
})();

/** O ponto do trecho a uma fração f dele, e em que vaga a pessoa entra. */
export function noTrecho(t: Trecho, f: number): { p: Point3; vaga: string } {
  const p: Point3 = [
    t.de[0] + (t.ate[0] - t.de[0]) * f,
    t.de[1] + (t.ate[1] - t.de[1]) * f,
    t.de[2] + (t.ate[2] - t.de[2]) * f,
  ];
  if (t.lance < 0) return { p, vaga: `l-${t.patamar}` };
  const l = LANCES[t.lance];
  const u = t.u0 + (t.u1 - t.u0) * f;
  const j = Math.max(0, Math.min(l.pecas - 1, Math.floor((u / l.L) * l.pecas)));
  return { p, vaga: `p-${t.lance}-${j}-${t.escada}` };
}

// ------------------------------------------------------------------ antes ---

/**
 * Antes: a subida a pé, por um beco que serpenteia encosta acima mais ou
 * menos por onde depois passam as escadas, com degraus soltos (riscos curtos
 * de lado a lado) sobre a encosta intacta. Os pontos vêm a cada ~3 unidades.
 */
export const BECO: Point3[] = (() => {
  const pts: Point3[] = [];
  for (let i = 0; i < VIRADAS.length - 1; i++) {
    const [ax, ay] = VIRADAS[i];
    const [bx, by] = VIRADAS[i + 1];
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3);
    const [vx, vy] = [-(by - ay), bx - ax].map(
      (c) => c / Math.hypot(bx - ax, by - ay),
    );
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const desvio =
        2.2 * Math.sin(t * Math.PI * 2 + i * 1.3) * Math.sin(t * Math.PI);
      const [x, y] = [
        ax + (bx - ax) * t + vx * desvio,
        ay + (by - ay) * t + vy * desvio,
      ];
      pts.push([x, y, encosta(x, y) + 0.1]);
    }
  }
  const [lx, ly] = VIRADAS[VIRADAS.length - 1];
  pts.push([lx, ly, encosta(lx, ly) + 0.1]);
  return pts;
})();

/** O desenho do beco: as duas bordas e os degraus. */
function beco() {
  const bordas: string[] = [];
  const degraus: string[] = [];
  const lado = (i: number, off: number): Point3 => {
    const a = BECO[Math.max(0, i - 1)];
    const b = BECO[Math.min(BECO.length - 1, i + 1)];
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [x, y] = [
      BECO[i][0] - ((b[1] - a[1]) / n) * off,
      BECO[i][1] + ((b[0] - a[0]) / n) * off,
    ];
    return [x, y, encosta(x, y) + 0.1];
  };
  for (const off of [-1.1, 1.1])
    bordas.push(
      k.pathOf(
        k.pointsAt(
          BECO.map((_, i) => lado(i, off)),
          P,
        ),
      ),
    );
  for (let i = 0; i < BECO.length; i++) {
    // Degraus a cada metro e meio, entre um ponto e o seguinte.
    for (const f of [0, 0.5]) {
      const j = Math.min(BECO.length - 1, i + 1);
      const m = (p: Point3, q: Point3): Point3 => {
        const x = p[0] + (q[0] - p[0]) * f;
        const y = p[1] + (q[1] - p[1]) * f;
        return [x, y, encosta(x, y) + 0.1];
      };
      degraus.push(
        k.pathOf(
          k.pointsAt(
            [m(lado(i, -1.1), lado(j, -1.1)), m(lado(i, 1.1), lado(j, 1.1))],
            P,
          ),
        ),
      );
    }
  }
  return (
    L(bordas.join(""), { tone: "lo" }) + L(degraus.join(""), { tone: "faint" })
  );
}

/** Vagas das pessoas do beco: uma por trecho, na profundidade dele. */
function vagasDoBeco(): Item[] {
  return BECO.slice(0, -1).map((p, i) => {
    const q = BECO[i + 1];
    return {
      d: fundoDe((p[0] + q[0]) / 2, (p[1] + q[1]) / 2),
      svg: `<g data-antes><g data-pessoas="a-${i}"></g></g>`,
    };
  });
}

// --------------------------------------------------------------- montagem ---

function corpo() {
  const casario = casas();
  const itens: Item[] = [
    ...casario.itens,
    ...arvoresSoltas(casario.ocupados),
    ...arvoresDosTaludes(),
    ...pracas(),
    ...vagasDoBeco(),
  ];
  LANCES.forEach((l, i) => {
    for (let j = 0; j < l.pecas; j++) {
      const [x, y] = noLance(l, (l.L * (j + 0.5)) / l.pecas, 0);
      itens.push({
        d: fundoDe(x, y),
        svg: `<g data-lance="${i}">${pedaco(i, j)}</g>`,
      });
    }
  });
  // Os patamares são placas rentes ao chão: entram antes de tudo o que fica em
  // pé. Os do meio chegam com o lance que termina neles; as praças, no fim.
  const ultimo = VIRADAS.length - 1;
  const patamares = VIRADAS.map((_, i) =>
    i === 0 || i === ultimo
      ? `<g data-praca>${patamar(i)}</g>`
      : `<g data-patamar="${i}">${patamar(i)}</g>`,
  ).join("");
  itens.sort((a, b) => a.d - b.d);
  // O terreno escavado embaixo; por cima, a encosta intacta do antes, que some com a rolagem.
  const depois = [
    cortes(ALTURAS),
    superficie(ALTURAS),
    curvasDeNivel(ALTURAS),
  ].join("");
  const antes = [
    cortes(ALTURAS_ANTES),
    superficie(ALTURAS_ANTES),
    curvasDeNivel(ALTURAS_ANTES),
    beco(),
  ].join("");
  return [
    base(),
    depois,
    `<g data-antes>${antes}</g>`,
    patamares,
    ...itens.map((i) => i.svg),
  ].join("");
}

export const CORPO = corpo();

export const translada = (p: Point3) => k.translateAlong(P, p);
