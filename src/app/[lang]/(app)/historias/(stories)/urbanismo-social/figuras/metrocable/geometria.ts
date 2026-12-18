import type { Plan, Point3, Projection } from "../../anatomia/iso-kit";
import * as k from "../../anatomia/iso-kit";
import {
  ANDAR,
  type Casa,
  casario,
  casasNoLote,
  ruido,
} from "../comum/casario";

/**
 * Metrocable em maquete, no método da skill Anatomy: uma base sobre pés, a
 * encosta coberta de casas e o teleférico de cabo contínuo. O cabo é um laço
 * fechado entre duas rodas: a da estação do vale (com o metrô ao lado, à
 * maneira de Acevedo) e a do alto. As cabines sobem por uma perna e descem
 * pela outra.
 *
 * Mundo: x e y no chão, z para cima; 1 unidade ≈ 0,5 m. Um andar tem 10, uma
 * cabine 8 de altura, a roda 14 de diâmetro (a bitola entre as duas pernas).
 * A distância ao longo da linha está encurtada — a linha real tem uns 2 km —,
 * mas as alturas e os tamanhos são coerentes entre si.
 *
 * A linha corre ao longo de y, do vale (y positivo, perto do leitor) ao alto
 * (y negativo, ao fundo), num corredor central (|x| < 18). A encosta é uma
 * grade de lotes: fileiras ao longo de y, colunas ao longo de x. A ordem de
 * pintura percorre as fileiras de trás para a frente e, em cada fileira, as
 * colunas da esquerda para a direita — numa grade de caixas vista deste lado
 * isso é sempre correto. As cabines entram em espaços reservados na fileira
 * do corredor onde estão.
 */

export const LARGURA = 600;
export const ALTURA = 900;

// ------------------------------------------------------------------- base ---

const BASE: Plan = { x: -92, y: -196, w: 184, d: 432, r: 6 };
const BASE_H = 14;
const PE_H = 6;

// ------------------------------------------------------------------ grade ---

/** Fileiras ao longo de y: a 0 é a do fundo. */
const FILA = 24;
const Y_FUNDO = -190;
export const N_FILAS = 15;
const yDaFila = (r: number) => ({
  de: Y_FUNDO + FILA * r,
  ate: Y_FUNDO + FILA * (r + 1),
});
export const filaDe = (y: number) =>
  Math.max(0, Math.min(N_FILAS - 1, Math.floor((y - Y_FUNDO) / FILA)));

/** Corredor da linha e colunas de lotes de cada lado. */
const CORREDOR = 18;
const COLUNAS_ESQ = [-88, -64.7, -41.3, -CORREDOR];
const COLUNAS_DIR = [CORREDOR, 41.3, 64.7, 88];

/** Fileiras das estações (no corredor). */
const FILAS_ALTO = [0, 1, 2];
const FILAS_VALE = [12, 13, 14];

/** Perfil do morro: suave no pé, mais íngreme no alto. */
function chao(y: number) {
  const t = Math.max(0, Math.min(1, (170 - y) / 360));
  return 6 + 143 * t ** 1.4;
}

/** Altura de um lote: o perfil, um pouco mais alto longe do corredor, e um ruído. */
function alturaDoLote(xc: number, r: number) {
  const { de, ate } = yDaFila(r);
  const yc = (de + ate) / 2;
  const lateral = 0.07 * (Math.abs(xc) - CORREDOR);
  return Math.round(chao(yc) + lateral + (ruido(xc, r) - 0.5) * 8);
}

const alturaDoCorredor = (r: number) => {
  const { de, ate } = yDaFila(r);
  return Math.round(chao((de + ate) / 2));
};

// ------------------------------------------------------------- a linha ---

/** Meia bitola: distância de cada perna do cabo ao eixo (= raio das rodas). */
export const W = 7;

const BOCA_VALE = 98;
const BOCA_ALTO = -118;
const RODA_VALE = 156;
const RODA_ALTO = -176;
const PISO_VALE = 30;
const CABO_VALE = 46;
const CABO_ALTO = 148;
const PISO_ALTO = CABO_ALTO - 16;

const TORRES = [44, -28];

/** Raio do trilho de desacoplamento: as cabines contornam a roda por fora, sem tocar os pilares. */
const RAIO_TRILHO = W + 3.4;

/** Faixa em x da escada de acesso à estação do alto (fora do caminho das cabines). */
const ACESSO_ALTO: [number, number] = [12.2, 16.6];

const retaDoCabo = (y: number) =>
  CABO_VALE +
  ((BOCA_VALE - y) / (BOCA_VALE - BOCA_ALTO)) * (CABO_ALTO - CABO_VALE);

/** Apoios do cabo no vão livre, do vale ao alto: boca, torres, boca. */
const APOIOS: [number, number][] = [
  [BOCA_VALE, CABO_VALE],
  ...TORRES.map((y) => [y, retaDoCabo(y)] as [number, number]),
  [BOCA_ALTO, CABO_ALTO],
];

/** Altura do cabo em y: reto dentro das estações; catenária entre os apoios. */
export function alturaDoCabo(y: number) {
  if (y >= BOCA_VALE) return CABO_VALE;
  if (y <= BOCA_ALTO) return CABO_ALTO;
  for (let i = 0; i < APOIOS.length - 1; i++) {
    const [ya, za] = APOIOS[i];
    const [yb, zb] = APOIOS[i + 1];
    if (y <= ya && y >= yb) {
      const t = (ya - y) / (ya - yb);
      const flecha = 0.03 * (ya - yb);
      return za + t * (zb - za) - 4 * flecha * t * (1 - t);
    }
  }
  return CABO_ALTO;
}

// Cabine: pendurada abaixo do cabo.
const CAB = { w: 8, d: 9, h: 9, haste: 7 };

export const P: Projection = k.fitProjection(
  [
    ...k.boxCorners(BASE, -BASE_H - PE_H, 0),
    [BASE.x, BASE.y, PISO_ALTO + 32],
    [BASE.x + BASE.w, BASE.y, PISO_ALTO + 32],
  ],
  LARGURA,
  ALTURA,
  { pad: 12, azimuth: 72 },
);

const at = (p: Point3) => k.iso(p, P);
const S = (paths: k.SolidPaths, style?: k.SolidStyle) =>
  k.solidSvg(paths, style);
const L = (d: string, style?: k.LineStyle) => k.lineSvg(d, style);
const D = (
  points: [number, number][],
  style?: { size?: number; tone?: k.Tone },
) => k.dotsSvg(points, style);
const { muro, casa, planta, retanguloNaFace } = casario(P);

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
  // Régua na borda da frente: um tique a cada 4 unidades (2 m), um maior a cada 10 m.
  const regua: Plan = { x: -80, y: BASE.y + BASE.d - 10, w: 120, d: 6, r: 1 };
  out.push(S(k.slabOf(regua, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(
    regua.x + 4,
    regua.x + regua.w - 4,
    4,
    5,
    regua.y + 0.6,
    0.6,
    [1.8, 3.4],
    P,
  );
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  const placa: Plan = { x: 48, y: BASE.y + BASE.d - 12, w: 34, d: 9, r: 1 };
  out.push(S(k.slabOf(placa, 0, 0.8, P, 3), { tone: "lo", crease: "none" }));
  for (const [i, f] of [0.3, 0.5, 0.7].entries()) {
    const yy = placa.y + placa.d * f;
    out.push(
      L(
        k.lineOnTop(
          [placa.x + 4, yy],
          [placa.x + placa.w - (i === 2 ? 14 : 4), yy],
          0.8,
          P,
        ),
        { tone: "faint", free: true },
      ),
    );
  }
  out.push(
    D(
      [
        at([placa.x + 2, placa.y + placa.d / 2, 0.8]),
        at([placa.x + placa.w - 2, placa.y + placa.d / 2, 0.8]),
      ],
      { size: 0.4 },
    ),
  );
  return out.join("");
}

// ------------------------------------------------------------------ lotes ---

type Lote = { x0: number; x1: number; r: number; h: number };

const lotes: Lote[][] = Array.from({ length: N_FILAS }, (_, r) => {
  const fila: Lote[] = [];
  for (const cols of [COLUNAS_ESQ, COLUNAS_DIR]) {
    for (let c = 0; c < cols.length - 1; c++) {
      const x0 = cols[c];
      const x1 = cols[c + 1];
      fila.push({ x0, x1, r, h: alturaDoLote((x0 + x1) / 2, r) });
    }
  }
  return fila;
});

/** Altura do que está logo à frente (+y) e à direita (+x) de um lote, para saber quanto do muro aparece. */
function vizinhos(l: Lote) {
  const frente =
    l.r < N_FILAS - 1 ? (lotes[l.r + 1].find((o) => o.x0 === l.x0)?.h ?? 0) : 0;
  const direita =
    lotes[l.r].find((o) => o.x0 === l.x1)?.h ??
    (l.x1 === -CORREDOR ? alturaDoCorredor(l.r) : 0);
  return { frente, direita };
}

// ------------------------------------------------------------------ casas ---

function casasDoLote(l: Lote): Casa[] {
  return casasNoLote({ ...yDaFila(l.r), x0: l.x0, x1: l.x1, z: l.h, r: l.r });
}

function lote(l: Lote) {
  const { de, ate } = yDaFila(l.r);
  const { frente, direita } = vizinhos(l);
  const out = [
    S(
      k.slabOf(
        { x: l.x0, y: de, w: l.x1 - l.x0, d: ate - de, r: 0 },
        0,
        l.h,
        P,
        1,
      ),
      { tone: "mid", crease: "none" },
    ),
  ];
  out.push(muro(l.x0, l.x1, de, ate, l.h, frente, direita));
  // Beco atrás das casas, rente ao muro do lote de trás.
  out.push(
    L(k.lineOnTop([l.x0, de + 2.4], [l.x1, de + 2.4], l.h, P), {
      tone: "faint",
    }),
  );
  for (const c of casasDoLote(l)) out.push(casa(c));
  return out.join("");
}

// --------------------------------------------- corredor: rua-escadaria ---

/** Poste de luz: haste, braço para dentro da rua e a luminária. */
function poste(x: number, y: number, z: number) {
  const dentro = x > 0 ? -1 : 1;
  return [
    S(k.cylinder(x, y, 0.45, z, 10, P, 10), { tone: "mid", crease: "none" }),
    S(
      k.slabOf(
        { x: Math.min(x, x + dentro * 2.6), y: y - 0.3, w: 2.6, d: 0.6, r: 0 },
        z + 9.4,
        0.5,
        P,
        1,
      ),
      { tone: "mid", crease: "none" },
    ),
    S(
      k.slabOf(
        { x: x + dentro * 2.6 - 0.7, y: y - 0.7, w: 1.4, d: 1.4, r: 0.4 },
        z + 8.8,
        0.7,
        P,
        2,
      ),
      { tone: "hi", crease: "lo" },
    ),
  ].join("");
}

/** Lance de escada encostado no muro de trás, com os corrimãos e balaústres. */
function lance(
  x0: number,
  w: number,
  de: number,
  h: number,
  atras: number,
  espelho = 2,
  passo = 2,
) {
  const out: string[] = [];
  const sobe = atras - h;
  const degraus = Math.max(1, Math.round(sobe / espelho));
  for (let s = 0; s < degraus; s++) {
    const z0 = h + (s * sobe) / degraus;
    out.push(
      S(
        k.slabOf(
          { x: x0, y: de, w, d: (degraus - s) * passo, r: 0 },
          z0,
          sobe / degraus,
          P,
          1,
        ),
        { tone: "mid", crease: "none" },
      ),
    );
  }
  const fundo = de + degraus * passo;
  for (const x of [x0 + 0.6, x0 + w - 0.6]) {
    const corrimao = [k.segment([x, fundo, h + 3.6], [x, de, atras + 3.6], P)];
    for (let s = 0; s <= degraus; s += 2) {
      const y = fundo - s * passo;
      const zp = h + (s * sobe) / degraus;
      corrimao.push(k.segment([x, y, zp], [x, y, zp + 3.6], P));
    }
    out.push(L(corrimao.join(""), { tone: "lo" }));
  }
  return out.join("");
}

/** Canteiro encostado no muro, com duas plantas. */
function canteiro(x0: number, w: number, de: number, h: number) {
  return (
    S(k.slabOf({ x: x0, y: de, w, d: 4, r: 0 }, h, 2, P, 1, 0.2), {
      tone: "mid",
    }) +
    planta(x0 + w * 0.25, de + 2, h + 2) +
    planta(x0 + w * 0.7, de + 2, h + 2)
  );
}

function corredor(r: number) {
  const { de, ate } = yDaFila(r);
  const h = alturaDoCorredor(r);
  const out = [
    S(
      k.slabOf(
        { x: -CORREDOR, y: de, w: CORREDOR * 2, d: ate - de, r: 0 },
        0,
        h,
        P,
        1,
      ),
      { tone: "mid", crease: "none" },
    ),
  ];
  out.push(
    muro(
      -CORREDOR,
      CORREDOR,
      de,
      ate,
      h,
      r < N_FILAS - 1 ? alturaDoCorredor(r + 1) : 0,
      Infinity,
    ),
  );
  if (FILAS_ALTO.includes(r - 1)) {
    // Acesso à estação do alto: uma escada estreita e íngreme pela lateral
    // direita, fora do caminho das cabines; à esquerda, um canteiro junto ao
    // muro da estação.
    out.push(canteiro(-CORREDOR + 2, 12, de, h));
    out.push(
      lance(
        ACESSO_ALTO[0],
        ACESSO_ALTO[1] - ACESSO_ALTO[0],
        de,
        h,
        PISO_ALTO - 1.6,
        2.6,
        1.8,
      ),
    );
  } else if (r > 0) {
    // Os lances alternam de lado; do outro lado fica um canteiro. Da esquerda
    // para a direita, para a ordem de pintura.
    const atras = alturaDoCorredor(r - 1);
    const meia = CORREDOR - 3;
    if (r % 2 === 0) {
      out.push(lance(-CORREDOR + 2, meia, de, h, atras));
      out.push(canteiro(1, meia, de, h));
    } else {
      out.push(canteiro(-CORREDOR + 2, meia, de, h));
      out.push(lance(1, meia, de, h, atras));
    }
  }
  // Calçadas: as duas guias ao longo da rua, e um par de postes a cada duas fileiras.
  out.push(
    L(
      k.lineOnTop([-CORREDOR + 1.4, de], [-CORREDOR + 1.4, ate], h, P) +
        k.lineOnTop([CORREDOR - 1.4, de], [CORREDOR - 1.4, ate], h, P),
      { tone: "faint" },
    ),
  );
  if (r % 2 === 1)
    out.push(
      poste(-CORREDOR + 1.6, ate - 3, h),
      poste(CORREDOR - 1.6, ate - 3, h),
    );
  return out.join("");
}

// ----------------------------------------------------------------- torres ---

function torre(y: number, parte: "fuste" | "travessa") {
  const r = filaDe(y);
  const z0 = alturaDoCorredor(r);
  const topo = alturaDoCabo(y) - 2.6;
  const out: string[] = [];
  if (parte === "fuste") {
    out.push(
      S(k.slabOf({ x: -5, y: y - 5, w: 10, d: 10, r: 0.8 }, z0, 2, P, 2, 0.4), {
        tone: "lo",
      }),
    );
    out.push(
      D(
        k
          .corners({ x: -5, y: y - 5, w: 10, d: 10, r: 0 }, 1.6)
          .map(([x, yy]) => at([x, yy, z0 + 2])),
        { size: 0.4 },
      ),
    );
    // Fuste tubular afinando em dois trechos, com o colar na emenda.
    const meio = z0 + 2 + (topo - 4 - z0 - 2) * 0.55;
    out.push(
      S(k.cylinder(0, y, 2.4, z0 + 2, meio - z0 - 2, P, 24), { tone: "mid" }),
    );
    out.push(S(k.cylinder(0, y, 2.9, meio - 1, 1.4, P, 24), { tone: "mid" }));
    out.push(
      S(k.cylinder(0, y, 1.9, meio + 0.4, topo - 4 - meio - 0.4, P, 24), {
        tone: "mid",
      }),
    );
    // Escada de manutenção na face de perto.
    const escada: string[] = [
      k.segment([1.4, y + 1.8, z0 + 3], [1.4, y + 1.8, topo - 4], P),
    ];
    for (let z = z0 + 5; z < topo - 4; z += 3)
      escada.push(k.segment([0.6, y + 2.1, z], [2.2, y + 1.4, z], P));
    out.push(L(escada.join(""), { tone: "faint" }));
  } else {
    // Travessa e o trem de roldanas de cada perna.
    out.push(
      S(
        k.slabOf(
          { x: -W - 4, y: y - 1.4, w: (W + 4) * 2, d: 2.8, r: 0.6 },
          topo - 4,
          2.4,
          P,
          2,
          0.3,
        ),
        { tone: "mid" },
      ),
    );
    for (const x of [-W, W]) {
      out.push(
        S(
          k.slabOf(
            { x: x - 1.2, y: y - 5, w: 2.4, d: 10, r: 0.8 },
            topo - 1.6,
            1.8,
            P,
            3,
            0.2,
          ),
          { tone: "hi", crease: "lo" },
        ),
      );
      out.push(
        D(
          [-3, 0, 3].map((dy) => at([x + 1.2, y + dy, topo - 0.7])),
          { size: 0.4, tone: "mid" },
        ),
      );
    }
  }
  return out.join("");
}

// ------------------------------------------------------------------- cabo ---

/** Trecho de uma perna do cabo dentro de [y0, y1] (catenária amostrada). */
function trechoDoCabo(lado: 1 | -1, y0: number, y1: number) {
  const pts: Point3[] = [];
  const n = Math.max(2, Math.ceil((y1 - y0) / 3));
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    pts.push([lado * W, y, alturaDoCabo(y)]);
  }
  return L(k.pathOf(k.pointsAt(pts, P)), { tone: "hi", className: "cabo" });
}

/** Roda de cabo (horizontal), com o cabo no aro, os raios e o cubo. */
function roda(yc: number, z: number) {
  const out: string[] = [];
  out.push(S(k.cylinder(0, yc, 2.6, z - 16, 14.4, P, 24), { tone: "mid" }));
  out.push(
    S(k.cylinder(0, yc, W + 0.8, z - 1.6, 1.6, P, 64, 0.3), {
      tone: "hi",
      crease: "lo",
    }),
  );
  out.push(L(k.ring(0, yc, W - 1.2, z, P, 64), { tone: "lo" }));
  out.push(
    L(raiosDaRoda(yc, z, 0), { tone: "mid", className: `raios raios-${yc}` }),
  );
  out.push(S(k.cylinder(0, yc, 1.8, z, 1.2, P, 20), { tone: "mid" }));
  // O cabo abraçando o aro.
  out.push(L(k.ring(0, yc, W, z, P, 64), { tone: "hi", className: "cabo" }));
  return out.join("");
}

// --------------------------------------------------------------- estações ---

/** Piso da plataforma: laje, faixas de embarque e guarda-corpo nas laterais. */
function pisoDaPlataforma(
  y0: number,
  y1: number,
  piso: number,
  abertura?: [number, number],
) {
  const out: string[] = [];
  const x0 = -CORREDOR;
  const x1 = CORREDOR;
  out.push(
    S(
      k.slabOf(
        { x: x0, y: y0, w: x1 - x0, d: y1 - y0, r: 0.8 },
        piso - 1.6,
        1.6,
        P,
        2,
        0.4,
      ),
      { tone: "mid" },
    ),
  );
  out.push(
    L(
      k.planOutline(
        { x: x0 + 2.5, y: y0 + 2.5, w: x1 - x0 - 5, d: y1 - y0 - 5, r: 0 },
        piso,
        P,
        1,
      ),
      { tone: "faint" },
    ),
  );
  // Faixas de embarque: onde as cabines param, dos dois lados.
  for (const x of [
    -RAIO_TRILHO + 4.6,
    -RAIO_TRILHO + 5.4,
    RAIO_TRILHO - 5.4,
    RAIO_TRILHO - 4.6,
  ])
    out.push(
      L(k.lineOnTop([x, y0 + 4], [x, y1 - 4], piso, P), { tone: "faint" }),
    );
  // Guarda-corpo nas laterais e, quando há escada chegando, dos dois lados dela.
  const grades: [Point3, Point3][] = [
    [
      [x0 + 0.8, y0 + 1, piso],
      [x0 + 0.8, y1 - 1, piso],
    ],
    [
      [x1 - 0.8, y0 + 1, piso],
      [x1 - 0.8, y1 - 1, piso],
    ],
  ];
  if (abertura) {
    grades.push([
      [x0 + 0.8, y1 - 0.8, piso],
      [abertura[0], y1 - 0.8, piso],
    ]);
    if (abertura[1] < x1 - 1.6)
      grades.push([
        [abertura[1], y1 - 0.8, piso],
        [x1 - 0.8, y1 - 0.8, piso],
      ]);
  }
  for (const [a, b] of grades) {
    const linhas = [
      k.segment([a[0], a[1], piso + 4], [b[0], b[1], piso + 4], P),
    ];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
    for (let i = 0; i <= n; i++)
      linhas.push(
        k.rise(
          [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n],
          piso,
          piso + 4,
          P,
        ),
      );
    out.push(L(linhas.join(""), { tone: "lo" }));
  }
  return out.join("");
}

/**
 * Trilho de desacoplamento: dentro da estação a garra solta o cabo e a cabine
 * passa a rolar neste trilho, mais devagar, contornando a roda em U. Fica um
 * pouco por fora do cabo, apoiado em mãos-francesas que descem até o piso.
 */
function trilho(yBoca: number, yRoda: number, zCabo: number, piso: number) {
  const R = RAIO_TRILHO;
  const z = zCabo + 1.6;
  const sentido = Math.sign(yRoda - yBoca);
  const pts: Point3[] = [
    [-R, yBoca, z],
    [-R, yRoda, z],
  ];
  for (let i = 1; i < 24; i++) {
    const a = Math.PI + (i / 24) * Math.PI;
    pts.push([R * Math.cos(a), yRoda - sentido * R * Math.sin(a), z]);
  }
  pts.push([R, yRoda, z], [R, yBoca, z]);
  const apoios: string[] = [];
  for (
    let y = yBoca + sentido * 10;
    sentido * (yRoda - y) > 0;
    y += sentido * 16
  ) {
    for (const s of [-1, 1]) {
      const xp = s * (R + 4.6);
      apoios.push(
        k.segment([xp, y, piso], [xp, y, z + 2], P),
        k.segment([xp, y, z + 2], [s * R, y, z], P),
      );
    }
  }
  return (
    L(apoios.join(""), { tone: "lo" }) +
    L(k.pathOf(k.pointsAt(pts, P)), { tone: "hi", className: "trilho" })
  );
}

/** Pilares ao longo das duas laterais, sob a cobertura. */
function pilares(
  c0: number,
  c1: number,
  piso: number,
  alturaTeto: number,
  lado: 1 | -1,
) {
  const lista: [number, number][] = [];
  const n = Math.max(1, Math.round((c1 - c0 - 4) / 11));
  for (let i = 0; i <= n; i++) {
    const y = c0 + 2 + ((c1 - c0 - 4) * i) / n;
    lista.push([lado * (CORREDOR - 2), y]);
  }
  lista.sort(
    (a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P),
  );
  return lista
    .map(
      ([x, y]) =>
        S(k.cylinder(x, y, 1.1, piso, alturaTeto - piso, P, 14), {
          tone: "mid",
        }) +
        S(k.cylinder(x, y, 1.6, alturaTeto - 1, 1, P, 14), { tone: "mid" }),
    )
    .join("");
}

/** Cobertura: laje com testeira, claraboia ao longo do meio e os parafusos dos cantos. */
function cobertura(y0: number, y1: number, z: number) {
  const teto: Plan = {
    x: -CORREDOR - 1,
    y: y0,
    w: CORREDOR * 2 + 2,
    d: y1 - y0,
    r: 1.5,
  };
  const out = [
    S(k.slabOf(teto, z, 2.4, P, 4, 0.8), {
      tone: "mid",
      inner: L(k.sideSeam(teto, z + 1, P, 4), { tone: "faint" }),
    }),
  ];
  const claraboia: Plan = { x: -6, y: y0 + 4, w: 12, d: y1 - y0 - 8, r: 0.6 };
  const nervuras: string[] = [];
  for (let y = claraboia.y + 2.4; y < claraboia.y + claraboia.d - 1; y += 2.4)
    nervuras.push(
      k.lineOnTop(
        [claraboia.x + 0.8, y],
        [claraboia.x + claraboia.w - 0.8, y],
        z + 3.6,
        P,
      ),
    );
  out.push(
    S(k.slabOf(claraboia, z + 2.4, 1.2, P, 3, 0.3), {
      tone: "mid",
      className: "vidro",
      inner: "",
    }),
  );
  out.push(L(nervuras.join(""), { tone: "lo" }));
  out.push(
    D(
      k.corners(teto, 4).map(([x, y]) => at([x, y, z + 2.4])),
      { size: 0.4 },
    ),
  );
  return out.join("");
}

/** Trem de roldanas na boca: segura o cabo na saída da estação. */
function bocaDaEstacao(y: number, z: number) {
  const out: string[] = [];
  out.push(
    S(
      k.slabOf(
        { x: -CORREDOR + 1, y: y - 1.4, w: CORREDOR * 2 - 2, d: 2.8, r: 0.5 },
        z + 4,
        2,
        P,
        2,
      ),
      { tone: "mid" },
    ),
  );
  for (const x of [-W, W]) {
    out.push(
      S(
        k.slabOf(
          { x: x - 0.6, y: y - 0.6, w: 1.2, d: 1.2, r: 0 },
          z + 1,
          3,
          P,
          1,
        ),
        { tone: "mid", crease: "none" },
      ),
    );
    out.push(
      S(
        k.slabOf(
          { x: x - 1.1, y: y - 4, w: 2.2, d: 8, r: 0.7 },
          z - 1.6,
          1.6,
          P,
          3,
          0.2,
        ),
        { tone: "hi", crease: "lo" },
      ),
    );
    out.push(
      D(
        [-2.4, 0, 2.4].map((dy) => at([x + 1.1, y + dy, z - 0.8])),
        { size: 0.35, tone: "mid" },
      ),
    );
  }
  return out.join("");
}

/** Fachada envidraçada: montantes e travessas numa face vertical. */
function panoDeVidro(
  face: "y" | "x",
  fixo: number,
  a: number,
  b: number,
  z0: number,
  z1: number,
) {
  const linhas: string[] = [];
  for (let t = a + 3.2; t < b - 0.5; t += 3.2)
    linhas.push(
      face === "y"
        ? k.segment([t, fixo, z0], [t, fixo, z1], P)
        : k.segment([fixo, t, z0], [fixo, t, z1], P),
    );
  for (const z of [z0 + (z1 - z0) / 3, z0 + ((z1 - z0) * 2) / 3])
    linhas.push(
      face === "y"
        ? k.segment([a, fixo, z], [b, fixo, z], P)
        : k.segment([fixo, a, z], [fixo, b, z], P),
    );
  return (
    L(linhas.join(""), { tone: "faint" }) +
    L(retanguloNaFace(face, fixo, a, b, z0, z1), { tone: "lo" })
  );
}

/**
 * Estação do vale: saguão envidraçado de dois andares, plataforma em cima,
 * cobertura sobre a boca (atrás) e a roda motriz à frente, descoberta.
 * As cabines dentro da estação entram em `vagas`, entre o piso e o resto.
 */
function estacaoVale(vagas: string, vagasFrente: string) {
  const { de } = yDaFila(FILAS_VALE[0]);
  const { ate } = yDaFila(FILAS_VALE[FILAS_VALE.length - 1]);
  const y0 = de + 2;
  const y1 = ate - 2;
  const z0 = 6;
  const out: string[] = [];
  const saguao: Plan = {
    x: -CORREDOR,
    y: y0,
    w: CORREDOR * 2,
    d: y1 - y0,
    r: 1.2,
  };
  const altura = PISO_VALE - 1.6 - z0;
  // Embasamento, a faixa entre os andares e os panos de vidro nas duas faces visíveis.
  const fachada =
    L(k.sideSeam(saguao, z0 + 1.4, P, 3), { tone: "lo" }) +
    L(k.sideSeam(saguao, z0 + ANDAR + 1.6, P, 3), { tone: "lo" }) +
    panoDeVidro("x", CORREDOR, y0 + 3, y1 - 3, z0 + 2.4, z0 + ANDAR + 0.8) +
    panoDeVidro(
      "x",
      CORREDOR,
      y0 + 3,
      y1 - 3,
      z0 + ANDAR + 2.6,
      altura + z0 - 1.6,
    ) +
    panoDeVidro(
      "y",
      y1,
      -CORREDOR + 3,
      CORREDOR - 3,
      z0 + ANDAR + 2.6,
      altura + z0 - 1.6,
    );
  out.push(
    S(k.slabOf(saguao, z0, altura, P, 3, 0.6), { tone: "mid", inner: fachada }),
  );
  // Entrada: portas de vidro e a marquise por cima.
  out.push(
    L(
      retanguloNaFace("y", y1, -8, -2, z0 + 1.4, z0 + 8) +
        retanguloNaFace("y", y1, 2, 8, z0 + 1.4, z0 + 8) +
        k.segment([-5, y1, z0 + 1.4], [-5, y1, z0 + 8], P) +
        k.segment([5, y1, z0 + 1.4], [5, y1, z0 + 8], P),
      { tone: "lo" },
    ),
  );
  out.push(
    S(
      k.slabOf({ x: -11, y: y1, w: 22, d: 4, r: 0.6 }, z0 + 9, 0.8, P, 2, 0.2),
      { tone: "mid" },
    ),
  );
  // Placa redonda do sistema na lateral, sem texto.
  const placa: Point3 = [CORREDOR, y1 - 8, z0 + 5];
  out.push(
    `<path class="iso-fill" d="${k.sideRing(placa, 2.6, "x", P, 28)}"/>` +
      L(k.sideRing(placa, 2.6, "x", P, 28), { tone: "mid" }) +
      L(k.sideRing(placa, 1.6, "x", P, 24), { tone: "lo" }),
  );
  out.push(pisoDaPlataforma(y0, y1, PISO_VALE));
  // De trás para a frente: pilares da esquerda, cabines atrás da roda, trilho,
  // cabo e roda, cabines à frente da roda, boca e pilares da direita.
  const coberta: [number, number] = [y0, y0 + 36];
  out.push(pilares(coberta[0], coberta[1], PISO_VALE, PISO_VALE + 26, -1));
  out.push(vagas);
  out.push(trilho(BOCA_VALE + 4, RODA_VALE, CABO_VALE, PISO_VALE));
  out.push(
    trechoDoCabo(-1, BOCA_VALE, RODA_VALE) +
      trechoDoCabo(1, BOCA_VALE, RODA_VALE),
  );
  out.push(roda(RODA_VALE, CABO_VALE));
  out.push(vagasFrente);
  out.push(bocaDaEstacao(BOCA_VALE + 1.5, CABO_VALE));
  out.push(pilares(coberta[0], coberta[1], PISO_VALE, PISO_VALE + 26, 1));
  out.push(cobertura(coberta[0] - 1, coberta[1], PISO_VALE + 26));
  // Passarela coberta até a plataforma do metrô.
  const pass: Plan = { x: -5, y: y1, w: 10, d: 184 - y1, r: 0.4 };
  out.push(S(k.slabOf(pass, PISO_VALE - 2, 2, P, 2, 0.3), { tone: "mid" }));
  for (const x of [pass.x + 0.6, pass.x + pass.w - 0.6]) {
    const p: string[] = [
      k.segment(
        [x, pass.y, PISO_VALE + 3.5],
        [x, pass.y + pass.d, PISO_VALE + 3.5],
        P,
      ),
    ];
    for (let y = pass.y + 3; y < pass.y + pass.d; y += 3)
      p.push(k.rise([x, y], PISO_VALE, PISO_VALE + 3.5, P));
    out.push(L(p.join(""), { tone: "lo" }));
  }
  return out.join("");
}

/**
 * Estação do alto: embasamento de pedra no morro, plataforma com a cobertura
 * sobre a boca (na frente) e a roda de retorno atrás, à vista, com o
 * contrapeso que tensiona o cabo. A escadaria da rua chega pela frente.
 */
function estacaoAlto(vagas: string, vagasFrente: string) {
  const { de } = yDaFila(FILAS_ALTO[0]);
  const { ate } = yDaFila(FILAS_ALTO[FILAS_ALTO.length - 1]);
  const y0 = de + 2;
  const y1 = ate - 2;
  const z0 = Math.min(...FILAS_ALTO.map(alturaDoCorredor)) - 2;
  const out: string[] = [];
  const embasamento: Plan = {
    x: -CORREDOR,
    y: y0,
    w: CORREDOR * 2,
    d: y1 - y0,
    r: 1.2,
  };
  out.push(
    S(k.slabOf(embasamento, 0, PISO_ALTO - 1.6, P, 3, 0.6), { tone: "mid" }),
  );
  out.push(muro(-CORREDOR, CORREDOR, y0, y1, PISO_ALTO - 1.6, z0, z0));
  out.push(pisoDaPlataforma(y0, y1, PISO_ALTO, ACESSO_ALTO));
  const coberta: [number, number] = [y1 - 30, y1];
  out.push(pilares(coberta[0], coberta[1], PISO_ALTO, PISO_ALTO + 24, -1));
  out.push(vagas);
  out.push(trilho(BOCA_ALTO - 4, RODA_ALTO, CABO_ALTO, PISO_ALTO));
  out.push(
    trechoDoCabo(-1, RODA_ALTO, BOCA_ALTO) +
      trechoDoCabo(1, RODA_ALTO, BOCA_ALTO),
  );
  // Carro tensor sob a roda: corre em trilhos curtos e mantém o cabo esticado.
  const carro: Plan = { x: -4, y: RODA_ALTO - 4, w: 8, d: 8, r: 0.8 };
  out.push(
    L(
      k.lineOnTop(
        [-2.4, RODA_ALTO - 5.6],
        [-2.4, RODA_ALTO + 5.6],
        PISO_ALTO,
        P,
      ) +
        k.lineOnTop(
          [2.4, RODA_ALTO - 5.6],
          [2.4, RODA_ALTO + 5.6],
          PISO_ALTO,
          P,
        ),
      { tone: "lo" },
    ),
  );
  out.push(S(k.slabOf(carro, PISO_ALTO, 1.2, P, 3, 0.3), { tone: "mid" }));
  out.push(roda(RODA_ALTO, CABO_ALTO));
  out.push(vagasFrente);
  out.push(bocaDaEstacao(BOCA_ALTO - 1.5, CABO_ALTO));
  out.push(pilares(coberta[0], coberta[1], PISO_ALTO, PISO_ALTO + 24, 1));
  out.push(cobertura(coberta[0], coberta[1] + 1, PISO_ALTO + 24));
  return out.join("");
}

// ------------------------------------------------------------------ metrô ---

function metro() {
  const out: string[] = [];
  const x0 = BASE.x + 4;
  const x1 = BASE.x + BASE.w - 4;
  const plataformaMetro: Plan = { x: x0, y: 184, w: x1 - x0, d: 12, r: 1 };
  out.push(S(k.slabOf(plataformaMetro, 0, 6, P, 3, 0.6), { tone: "mid" }));
  out.push(L(k.lineOnTop([x0 + 2, 194], [x1 - 2, 194], 6, P), { tone: "lo" }));
  // Escada que recebe a passarela.
  out.push(
    S(
      k.slabOf(
        { x: -6, y: 184, w: 12, d: 9, r: 0.8 },
        6,
        PISO_VALE - 8,
        P,
        2,
        0.5,
      ),
      { tone: "mid" },
    ),
  );
  for (let z = 10; z < PISO_VALE - 2; z += 4)
    out.push(L(k.segment([-6, 193, z], [6, 193, z], P), { tone: "faint" }));
  const leito: Plan = { x: x0, y: 196, w: x1 - x0, d: 26, r: 1 };
  out.push(S(k.slabOf(leito, 0, 4, P, 3, 0.6), { tone: "lo" }));
  for (const y of [202, 216])
    out.push(L(k.lineOnTop([x0 + 2, y], [x1 - 2, y], 4.6, P), { tone: "mid" }));
  const dorm: string[] = [];
  for (let x = x0 + 4; x < x1 - 2; x += 4)
    dorm.push(k.lineOnTop([x, 199], [x, 219], 4, P));
  out.push(L(dorm.join(""), { tone: "faint" }));
  for (const x of [-80, -40, 40, 80]) {
    out.push(
      S(k.slabOf({ x: x - 1, y: 197, w: 2, d: 2, r: 0.4 }, 4, 26, P, 1), {
        tone: "mid",
        crease: "none",
      }),
    );
    out.push(
      S(
        k.slabOf({ x: x - 0.7, y: 197, w: 1.4, d: 13, r: 0.3 }, 28, 1.2, P, 1),
        { tone: "mid", crease: "none" },
      ),
    );
  }
  // O trem anda: chega pela esquerda, para na estação e sai pela direita. A
  // versão com o vagão do passageiro aceso fica por cima da cinza (a
  // opacidade faz a transição), e o recorte esconde o que passa das pontas.
  out.push(
    `<defs><clipPath id="recorte-do-trem"><path d="${recorteDoTrem(x0, x1)}"/></clipPath></defs>`,
  );
  out.push(
    `<g clip-path="url(#recorte-do-trem)"><g data-trem>${trem(false)}<g data-trem-rosa style="display:none">${trem(true)}</g></g></g>`,
  );
  out.push(
    L(k.segment([x0 + 2, 209, 27.8], [x1 - 2, 209, 27.8], P), { tone: "lo" }),
  );
  return out.join("");
}

/** Vagão em que o passageiro viaja (0 = o da esquerda). */
const VAGAO_DO_PASSAGEIRO = 1;

/** Trem de três carros, parado na estação (o componente o desloca ao longo de x). */
function trem(rosa: boolean) {
  const out: string[] = [];
  const CARROS = [-86, -40, 6];
  const CW = 44;
  const yc0 = 202;
  const yc1 = 216;
  const zPiso = 8;
  const zTeto = 21;
  const roda = (x: number) => {
    const d = k.sideRing([x, yc1 - 0.6, 5.4], 1.9, "y", P, 24);
    return (
      `<path class="iso-fill" d="${d}"/>` +
      L(d, { tone: "mid" }) +
      D([at([x, yc1 - 0.6, 5.4])], { size: 0.4, tone: "mid" })
    );
  };
  CARROS.forEach((xc, i) => {
    const cabine = i === CARROS.length - 1;
    // O vagão do passageiro: o do meio, cuja porta para junto da escada.
    const lit = rosa && i === VAGAO_DO_PASSAGEIRO;
    // Truques: um em cada ponta, com duas rodas à mostra.
    for (const xb of [xc + 6, xc + CW - 16]) {
      out.push(
        S(
          k.slabOf(
            { x: xb, y: yc0 + 1.5, w: 10, d: yc1 - yc0 - 3, r: 0.6 },
            4.6,
            2.8,
            P,
            2,
            0.3,
          ),
          { tone: "lo" },
        ),
      );
      out.push(roda(xb + 2.4), roda(xb + 7.6));
    }
    // Saia, corpo e teto.
    const carro: Plan = {
      x: xc,
      y: yc0,
      w: CW,
      d: yc1 - yc0,
      r: cabine ? 0.8 : 0.8,
    };
    out.push(
      S(k.slabOf(k.insetPlan(carro, 0.6), 7, 1.2, P, 2), {
        tone: "lo",
        crease: "none",
        lit,
      }),
    );
    const corpoTrem = k.slabOf(carro, zPiso, zTeto - zPiso, P, 3, 0.5);
    const linhas: string[] = [];
    // Faixa sob as janelas, ao longo das duas faces visíveis.
    linhas.push(k.segment([xc, yc1, 12], [xc + CW, yc1, 12], P));
    // Janelas entre as portas e portas duplas com a junta no meio.
    const portas = [xc + 9, xc + CW - 15];
    for (const xp of portas) {
      linhas.push(
        k.pathOf(
          k.pointsAt(
            [
              [xp, yc1, zPiso + 0.6],
              [xp, yc1, 18.6],
              [xp + 6, yc1, 18.6],
              [xp + 6, yc1, zPiso + 0.6],
            ],
            P,
          ),
        ),
      );
      linhas.push(
        k.segment([xp + 3, yc1, zPiso + 0.6], [xp + 3, yc1, 18.6], P),
      );
    }
    const janelas: string[] = [];
    for (let x = xc + 2.5; x < xc + CW - 2; x += 5.2) {
      if (portas.some((xp) => x + 4 > xp - 0.6 && x < xp + 6.6)) continue;
      if (cabine && x > xc + CW - 7) continue;
      janelas.push(retanguloNaFace("y", yc1, x, x + 4, 13, 18));
    }
    out.push(
      S(corpoTrem, {
        tone: "mid",
        lit,
        inner:
          L(linhas.join(""), { tone: "lo" }) +
          L(janelas.join(""), { tone: "lo" }),
      }),
    );
    if (cabine) {
      // Para-brisa e faróis na frente do carro (face +x).
      const xf = xc + CW;
      out.push(
        L(retanguloNaFace("x", xf, yc0 + 2, yc1 - 2, 13, 18.6), { tone: "lo" }),
      );
      out.push(
        L(
          k.segment([xf, (yc0 + yc1) / 2, 13], [xf, (yc0 + yc1) / 2, 18.6], P),
          { tone: "faint" },
        ),
      );
      out.push(
        D([at([xf, yc0 + 3, 10]), at([xf, yc1 - 3, 10])], {
          size: 0.6,
          tone: "hi",
        }),
      );
    }
    // Teto: cobertura rebaixada e dois aparelhos de ar.
    out.push(
      S(k.slabOf(k.insetPlan(carro, 1.4), zTeto, 0.8, P, 3), {
        tone: "mid",
        crease: "none",
        lit,
      }),
    );
    for (const xa of [xc + 8, xc + CW - 16]) {
      out.push(
        S(
          k.slabOf(
            { x: xa, y: yc0 + 4, w: 8, d: yc1 - yc0 - 8, r: 0.6 },
            zTeto + 0.8,
            1.6,
            P,
            2,
            0.3,
          ),
          { tone: "mid" },
        ),
      );
      out.push(
        L(
          k.lineOnTop([xa + 2, yc0 + 5], [xa + 2, yc1 - 5], zTeto + 2.4, P) +
            k.lineOnTop([xa + 4, yc0 + 5], [xa + 4, yc1 - 5], zTeto + 2.4, P) +
            k.lineOnTop([xa + 6, yc0 + 5], [xa + 6, yc1 - 5], zTeto + 2.4, P),
          { tone: "faint" },
        ),
      );
    }
    // Pantógrafo no carro do meio: base, braços em losango e a sapata no fio.
    if (i === 1) {
      const xp = xc + CW / 2;
      const yp = (yc0 + yc1) / 2;
      out.push(
        S(
          k.slabOf(
            { x: xp - 3, y: yp - 2, w: 6, d: 4, r: 0.4 },
            zTeto + 0.8,
            0.8,
            P,
            1,
          ),
          { tone: "mid", crease: "none" },
        ),
      );
      out.push(
        L(
          k.pathOf(
            k.pointsAt(
              [
                [xp - 2.6, yp, zTeto + 1.6],
                [xp, yp, 25],
                [xp + 2.6, yp, zTeto + 1.6],
              ],
              P,
            ),
          ) +
            k.pathOf(
              k.pointsAt(
                [
                  [xp - 2.6, yp, 25.8],
                  [xp, yp, 25],
                  [xp + 2.6, yp, 25.8],
                ],
                P,
              ),
            ) +
            k.segment([xp, yp, 25], [xp, yp, 27.4], P),
          { tone: "mid" },
        ),
      );
      out.push(
        S(
          k.slabOf(
            { x: xp - 3, y: yp - 0.4, w: 6, d: 0.8, r: 0.2 },
            27.4,
            0.4,
            P,
            1,
          ),
          { tone: "hi", crease: "none" },
        ),
      );
    }
    // Sanfona entre um carro e o próximo.
    if (i < CARROS.length - 1) {
      out.push(
        S(
          k.slabOf(
            {
              x: xc + CW,
              y: yc0 + 3,
              w: CARROS[i + 1] - xc - CW,
              d: yc1 - yc0 - 6,
              r: 0,
            },
            zPiso + 1,
            10,
            P,
            1,
          ),
          { tone: "lo", crease: "none" },
        ),
      );
    }
  });
  return out.join("");
}

/** Contorno, na tela, da faixa do leito: o trem só aparece dentro dele. */
function recorteDoTrem(x0: number, x1: number) {
  const pts = k
    .boxCorners({ x: x0, y: 196, w: x1 - x0, d: 26, r: 0 }, 0, 34)
    .map(at);
  return k.pathOf(envoltoria(pts), true);
}

/** Envoltória convexa (cadeia monótona) de pontos na tela. */
function envoltoria(pts: [number, number][]) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cruz = (o: number[], a: number[], b: number[]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const metade = (lista: [number, number][]) => {
    const h: [number, number][] = [];
    for (const q of lista) {
      while (h.length >= 2 && cruz(h[h.length - 2], h[h.length - 1], q) <= 0)
        h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...metade(p), ...metade([...p].reverse())];
}

// ----------------------------------------------------------------- cabine ---

/**
 * Cabine montada em repouso na origem: (0, 0, 0) é o ponto da garra no cabo.
 * De baixo para cima: saia mais estreita, corpo, faixa de vidro recuada com
 * os montantes, teto abaulado; em cima, a haste e a garra com as roldanas.
 */
export function cabineSvg(acesa: boolean) {
  const out: string[] = [];
  const zTopo = -CAB.haste;
  const zb = zTopo - CAB.h;
  const corpo: Plan = {
    x: -CAB.w / 2,
    y: -CAB.d / 2,
    w: CAB.w,
    d: CAB.d,
    r: 1.4,
  };
  const vidro = k.insetPlan(corpo, 0.35);
  const est = { tone: "hi" as const, crease: "lo" as const, lit: acesa };
  out.push(
    S(k.slabOf(k.insetPlan(corpo, 0.8), zb, 1, P, 4, 0.2), {
      ...est,
      tone: "mid",
    }),
  );
  out.push(S(k.slabOf(corpo, zb + 1, 2.6, P, 5, 0.3), est));
  // Vidro: montantes nas duas faces visíveis e a junta da porta na lateral.
  const zv0 = zb + 3.6;
  const zv1 = zb + 7.4;
  const montantes: string[] = [];
  for (const x of [-1.4, 1.4])
    montantes.push(
      k.segment([x, vidro.y + vidro.d, zv0], [x, vidro.y + vidro.d, zv1], P),
    );
  for (const y of [-2.2, 0, 2.2])
    montantes.push(
      k.segment([vidro.x + vidro.w, y, zv0], [vidro.x + vidro.w, y, zv1], P),
    );
  out.push(
    S(k.slabOf(vidro, zv0, zv1 - zv0, P, 5), {
      ...est,
      tone: "mid",
      className: "vidro",
      inner: L(montantes.join(""), { tone: acesa ? "lit" : "lo" }),
    }),
  );
  out.push(S(k.slabOf(corpo, zv1, 1.2, P, 5, 0.3), est));
  out.push(S(k.slabOf(k.insetPlan(corpo, 1), zv1 + 1.2, 0.6, P, 4, 0.3), est));
  // Haste e garra.
  out.push(
    S(
      k.slabOf(
        { x: -0.6, y: -0.6, w: 1.2, d: 1.2, r: 0.5 },
        zTopo + 0.6,
        CAB.haste - 1.6,
        P,
        2,
      ),
      { tone: "mid", crease: "none" },
    ),
  );
  out.push(
    S(k.slabOf({ x: -1, y: -2.6, w: 2, d: 5.2, r: 0.8 }, -1.2, 2, P, 3, 0.2), {
      tone: "hi",
      crease: "lo",
      lit: acesa,
    }),
  );
  out.push(
    D([at([1, -1.6, 0.8]), at([1, 1.6, 0.8])], { size: 0.4, tone: "mid" }),
  );
  return out.join("");
}

// ------------------------------------------------------------ o laço ---

/** Onde a cabine está: no vão, subindo ou descendo, ou desacoplada numa estação. */
export type Estado = "subindo" | "descendo" | "vale" | "alto";

type Amostra = { p: Point3; f: number; estado: Estado; fracao: number };

/** Velocidade da cabine no trilho da estação, como fração da do cabo. */
const LENTO = 0.4;
/** Distância em que a cabine desacelera (ou acelera) no trilho. */
const RAMPA = 16;

/**
 * O caminho de uma cabine pelo laço inteiro, amostrado a cada ~1 unidade. No
 * vão ela vai presa ao cabo, na velocidade dele. Na boca da estação a garra
 * solta o cabo e a cabine passa para o trilho: desacelera, contorna a roda em
 * U devagar (é quando embarcam) e acelera de novo até prender no cabo da
 * outra perna. O cabo e as rodas nunca mudam de velocidade; só a cabine.
 */
function caminho(): Amostra[] {
  const R = RAIO_TRILHO;
  const zv = CABO_VALE + 1.6;
  const za = CABO_ALTO + 1.6;
  const out: Amostra[] = [];
  const reta = (
    a: Point3,
    b: Point3,
    estado: Estado,
    f: (d: number, total: number) => number,
  ) => {
    const total = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(1, Math.ceil(total));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      out.push({
        p: [
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t,
          a[2] + (b[2] - a[2]) * t,
        ],
        f: f(t * total, total),
        estado,
        fracao: 0,
      });
    }
  };
  const arco = (
    yc: number,
    z: number,
    de: number,
    ate: number,
    estado: Estado,
  ) => {
    const n = Math.ceil(Math.abs(ate - de) * R);
    for (let i = 0; i < n; i++) {
      const a = de + ((ate - de) * i) / n;
      out.push({
        p: [R * Math.cos(a), yc + R * Math.sin(a), z],
        f: LENTO,
        estado,
        fracao: 0,
      });
    }
  };
  const vao = (lado: 1 | -1) => {
    const estado: Estado = lado === 1 ? "subindo" : "descendo";
    const n = Math.ceil(BOCA_VALE - BOCA_ALTO);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const y =
        lado === 1
          ? BOCA_VALE - (BOCA_VALE - BOCA_ALTO) * t
          : BOCA_ALTO + (BOCA_VALE - BOCA_ALTO) * t;
      out.push({ p: [lado * W, y, alturaDoCabo(y)], f: 1, estado, fracao: t });
    }
  };
  const freia = (d: number) => LENTO + (1 - LENTO) * Math.max(0, 1 - d / RAMPA);
  const acelera = (d: number, total: number) => freia(total - d);
  const cheio = () => 1;
  // Sai da estação do vale pela perna de perto, sobe, contorna a roda do alto...
  reta([R, RODA_VALE, zv], [R, BOCA_VALE + 6, zv], "vale", acelera);
  reta([R, BOCA_VALE + 6, zv], [W, BOCA_VALE, CABO_VALE], "subindo", cheio);
  vao(1);
  reta([W, BOCA_ALTO, CABO_ALTO], [R, BOCA_ALTO - 6, za], "alto", cheio);
  reta([R, BOCA_ALTO - 6, za], [R, RODA_ALTO, za], "alto", freia);
  arco(RODA_ALTO, za, 0, -Math.PI, "alto");
  // ... desce pela perna de longe e contorna a roda do vale.
  reta([-R, RODA_ALTO, za], [-R, BOCA_ALTO - 6, za], "alto", acelera);
  reta([-R, BOCA_ALTO - 6, za], [-W, BOCA_ALTO, CABO_ALTO], "descendo", cheio);
  vao(-1);
  reta([-W, BOCA_VALE, CABO_VALE], [-R, BOCA_VALE + 6, zv], "vale", cheio);
  reta([-R, BOCA_VALE + 6, zv], [-R, RODA_VALE, zv], "vale", freia);
  arco(RODA_VALE, zv, Math.PI, 0, "vale");
  return out;
}

const AMOSTRAS = caminho();

/** Tempo acumulado até cada amostra, em "unidades de cabo" (o cabo anda 1 por unidade). */
const TEMPOS = (() => {
  const t = [0];
  for (let i = 1; i <= AMOSTRAS.length; i++) {
    const a = AMOSTRAS[i - 1];
    const b = AMOSTRAS[i % AMOSTRAS.length];
    const ds = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]);
    t.push(t[i - 1] + ds / ((a.f + b.f) / 2));
  }
  return t;
})();

/** Duração de uma volta completa, em unidades de cabo. */
export const VOLTA = TEMPOS[TEMPOS.length - 1];

export type Posicao = {
  p: Point3;
  estado: Estado;
  fracao: number;
  lado: 1 | -1;
  fila: number;
};

/** Onde está a cabine no instante τ (em unidades de cabo). */
export function posicaoNoTempo(tau: number): Posicao {
  const t = ((tau % VOLTA) + VOLTA) % VOLTA;
  let lo = 0;
  let hi = TEMPOS.length - 1;
  while (hi - lo > 1) {
    const meio = (lo + hi) >> 1;
    if (TEMPOS[meio] <= t) lo = meio;
    else hi = meio;
  }
  const a = AMOSTRAS[lo];
  const b = AMOSTRAS[(lo + 1) % AMOSTRAS.length];
  const u = (t - TEMPOS[lo]) / (TEMPOS[lo + 1] - TEMPOS[lo] || 1);
  const p: Point3 = [
    a.p[0] + (b.p[0] - a.p[0]) * u,
    a.p[1] + (b.p[1] - a.p[1]) * u,
    a.p[2] + (b.p[2] - a.p[2]) * u,
  ];
  return {
    p,
    estado: a.estado,
    fracao: a.fracao + (b.fracao - a.fracao) * u,
    lado: p[0] >= 0 ? 1 : -1,
    fila: filaDe(p[1]),
  };
}

export const N_CABINES = 12;
/** Qual cabine é a acesa (a que o leitor acompanha). */
export const ACESA = 0;

/** Instante inicial: a cabine acesa a um terço da subida. */
export const INICIO = (() => {
  const i = AMOSTRAS.findIndex(
    (a) => a.estado === "subindo" && a.fracao >= 0.3,
  );
  return TEMPOS[Math.max(0, i)];
})();

/** Raios de uma roda girada de `angulo` (o desenho que muda a cada quadro). */
export function raiosDaRoda(yc: number, z: number, angulo: number) {
  return Array.from({ length: 8 }, (_, i) => {
    const a = angulo + (i / 8) * Math.PI * 2;
    return k.lineOnTop(
      [Math.cos(a) * 1.8, yc + Math.sin(a) * 1.8],
      [Math.cos(a) * (W - 1.2), yc + Math.sin(a) * (W - 1.2)],
      z,
      P,
    );
  }).join("");
}

/** As duas rodas, com o centro e a altura dos raios (para o componente girar). */
export const RODAS = [
  { id: "vale", yc: RODA_VALE, z: CABO_VALE },
  { id: "alto", yc: RODA_ALTO, z: CABO_ALTO },
] as const;

// --------------------------------------------- a jornada do passageiro ---

/*
 * A integração com o metrô, contada pelo rosa: o trem chega com o vagão do
 * passageiro aceso; parado na estação, o rosa passa do vagão para a cabine que
 * está contornando a roda (uma transição curta e suave); a cabine sobe o morro
 * e volta; embaixo o rosa passa de volta para o trem, que parte. O resto do
 * tempo os trens passam cinza.
 *
 * Tudo é medido no relógio do cabo (τ, em unidades de cabo; o componente anda
 * VELOCIDADE por segundo). O ciclo dura um múltiplo exato do intervalo entre
 * cabines: assim, no instante da baldeação, há sempre uma cabine passando no
 * ponto de embarque.
 */

/** Durações das etapas, em unidades de cabo (14 ≈ 1 s). */
const CHEGADA = 70;
const PARADA = 12;
const TRANSFERENCIA = 10;
const SAIDA = 70;
/** Quanto o trem anda para entrar ou sair por inteiro da maquete. */
const PERCURSO_DO_TREM = 200;

/** Instante da volta da cabine em que ela passa no ponto de embarque: a frente da roda do vale. */
const T_EMBARQUE = (() => {
  let i = AMOSTRAS.length - 1;
  while (
    i > 0 &&
    !(
      AMOSTRAS[i].estado === "vale" &&
      AMOSTRAS[i].p[1] > RODA_VALE &&
      Math.abs(AMOSTRAS[i].p[0]) < 0.6
    )
  )
    i--;
  return TEMPOS[i];
})();

/** Do início do ciclo ao meio da baldeação: o trem chega, para e o rosa começa a passar. */
const ANTES = CHEGADA + PARADA + TRANSFERENCIA / 2;
/** Do meio da baldeação de volta até o trem sair da maquete. */
const DEPOIS = TRANSFERENCIA / 2 + PARADA + SAIDA;
const INTERVALO_CABINES = VOLTA / N_CABINES;
/** O ciclo inteiro, arredondado para um número inteiro de intervalos entre cabines. */
const CICLO_EM_INTERVALOS = Math.ceil(
  (ANTES + VOLTA + DEPOIS + CHEGADA) / INTERVALO_CABINES,
);
const CICLO = CICLO_EM_INTERVALOS * INTERVALO_CABINES;
/** Início do ciclo 0: o meio da baldeação cai exatamente em T_EMBARQUE. */
const ORIGEM = T_EMBARQUE - ANTES;

/** O relógio começa com o trem do passageiro chegando. */
export const INICIO_JORNADA = ORIGEM + CICLO;

export type Jornada = {
  /** Deslocamento do trem ao longo de x (0 = parado na estação); null = sem trem. */
  trem: number | null;
  /** Quanto o vagão do passageiro está aceso (0 a 1). */
  rosaNoTrem: number;
  /** Cabine do passageiro neste ciclo. */
  cabine: number;
  /** Quanto essa cabine está acesa (0 a 1). */
  rosaNaCabine: number;
};

const chega = (u: number) => -PERCURSO_DO_TREM * (1 - u) * (1 - u);
const parte = (u: number) => PERCURSO_DO_TREM * u * u;
/** Rampa suave de 0 a 1 (smoothstep). */
const suave = (u: number) => {
  const t = Math.max(0, Math.min(1, u));
  return t * t * (3 - 2 * t);
};

export function jornadaNoTempo(tau: number): Jornada {
  const desde = tau - ORIGEM;
  const n = Math.floor(desde / CICLO);
  const j = desde - n * CICLO;
  const cabine = (n * CICLO_EM_INTERVALOS) % N_CABINES;

  // As duas baldeações: trem → cabine (ida) e cabine → trem (volta).
  const ida = CHEGADA + PARADA;
  const volta = ida + VOLTA;
  const naCabine =
    suave((j - ida) / TRANSFERENCIA) - suave((j - volta) / TRANSFERENCIA);
  const r: Jornada = {
    trem: null,
    rosaNoTrem: 0,
    cabine,
    rosaNaCabine: naCabine,
  };

  // O trem da ida: chega aceso, entrega o passageiro e sai cinza.
  const saiCinza = ida + TRANSFERENCIA + PARADA;
  // O trem da volta: chega cinza, recebe o passageiro e sai aceso.
  const chegaCinza = volta - PARADA - CHEGADA;
  const saiAceso = volta + TRANSFERENCIA + PARADA;
  if (j < CHEGADA) r.trem = chega(j / CHEGADA);
  else if (j < saiCinza) r.trem = 0;
  else if (j < saiCinza + SAIDA) r.trem = parte((j - saiCinza) / SAIDA);
  else if (j >= chegaCinza && j < chegaCinza + CHEGADA)
    r.trem = chega((j - chegaCinza) / CHEGADA);
  else if (j >= chegaCinza + CHEGADA && j < saiAceso) r.trem = 0;
  else if (j >= saiAceso && j < saiAceso + SAIDA)
    r.trem = parte((j - saiAceso) / SAIDA);
  // O rosa está no trem antes da ida e depois da volta: o complemento da cabine.
  if (r.trem !== null)
    r.rosaNoTrem =
      j < volta - TRANSFERENCIA
        ? 1 - suave((j - ida) / TRANSFERENCIA)
        : suave((j - volta) / TRANSFERENCIA);
  return r;
}

// ---------------------------------------------------------- montagem ---

/** Espaço reservado para as cabines de uma perna numa fileira do corredor. */
const vaga = (r: number, lado: 1 | -1, frente = false) =>
  `<g data-fila="${r}" data-lado="${lado}"${frente ? ' data-frente="1"' : ""}></g>`;

function corpo() {
  const out: string[] = [base()];
  // As cabines dentro de uma estação entram depois do piso dela, antes do resto.
  const vagasDaEstacao: string[] = [];
  const vagasDaFrente: string[] = [];
  for (let r = 0; r < N_FILAS; r++) {
    const fila = lotes[r];
    for (const l of fila.filter((o) => o.x1 <= -CORREDOR)) out.push(lote(l));
    const { de, ate } = yDaFila(r);
    if (FILAS_ALTO.includes(r)) {
      vagasDaEstacao.push(vaga(r, -1), vaga(r, 1));
      vagasDaFrente.push(vaga(r, -1, true), vaga(r, 1, true));
      if (r === FILAS_ALTO[FILAS_ALTO.length - 1])
        out.push(
          estacaoAlto(
            vagasDaEstacao.splice(0).join(""),
            vagasDaFrente.splice(0).join(""),
          ),
        );
    } else if (FILAS_VALE.includes(r)) {
      vagasDaEstacao.push(vaga(r, -1), vaga(r, 1));
      vagasDaFrente.push(vaga(r, -1, true), vaga(r, 1, true));
      if (r === FILAS_VALE[FILAS_VALE.length - 1])
        out.push(
          estacaoVale(
            vagasDaEstacao.splice(0).join(""),
            vagasDaFrente.splice(0).join(""),
          ),
        );
    } else {
      out.push(corredor(r));
      const y0 = Math.max(de, BOCA_ALTO);
      const y1 = Math.min(ate, BOCA_VALE);
      // O cabo de cada perna vem depois das cabines dela: fica sempre por cima.
      out.push(vaga(r, -1), trechoDoCabo(-1, y0, y1));
      for (const y of TORRES)
        if (filaDe(y) === r) out.push(torre(y, "fuste"), torre(y, "travessa"));
      out.push(vaga(r, 1), trechoDoCabo(1, y0, y1));
    }
    for (const l of fila.filter((o) => o.x0 >= CORREDOR)) out.push(lote(l));
  }
  out.push(metro());
  return out.join("");
}

export const CORPO = corpo();

export const translada = (p: Point3) => k.translateAlong(P, p);
