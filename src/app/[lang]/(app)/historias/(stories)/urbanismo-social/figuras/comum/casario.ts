import type { Plan, Point3, Projection } from "../../anatomia/iso-kit";
import * as k from "../../anatomia/iso-kit";

/**
 * Peças de casario compartilhadas pelas figuras (Metrocable, ponte): casas de
 * bairro de encosta com andares, janelas, lajes, telhados, varandas e caixas-
 * d'água; vasos com plantas; e o muro de arrimo de pedra. Cada figura tem a
 * sua projeção, então as peças vêm de uma fábrica: `casario(P)`.
 */

/** Ruído determinístico em [0, 1): as figuras não mudam a cada render. */
export function ruido(a: number, b: number) {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export type Telhado = "laje" | "ferros" | "duasAguas" | "umaAgua";

export type Casa = {
  plano: Plan;
  z: number;
  andares: number;
  /** O último andar é recuado, deixando um terraço na frente. */
  recuo: boolean;
  /** Os andares de cima avançam sobre a frente (balanço). */
  balanco: boolean;
  telhado: Telhado;
  caixa: boolean;
  antena: boolean;
  /** Tijolo aparente, sem reboco. */
  tijolo: boolean;
  /** Andar com varanda na frente (-1: nenhum). */
  varanda: number;
  /** Térreo com porta de enrolar e toldo (comércio). */
  comercio: boolean;
  /** Vasos no terraço. */
  plantas: boolean;
};

export const ANDAR = 10;
export const LAJE = 0.6;
export const BALANCO = 1.4;

/**
 * As casas de um lote retangular [x0, x1] × [de, ate], no chão z. `r` entra
 * no sorteio (a fileira, numa grade de lotes), para lotes iguais variarem.
 */
export function casasNoLote(l: {
  x0: number;
  x1: number;
  de: number;
  ate: number;
  z: number;
  r: number;
  maxAndares?: number;
}): Casa[] {
  const { de, ate } = l;
  const sorte = (n: number) =>
    ruido(l.x0 * 3.1 + n * 0.37, l.r * 7.7 + n * 1.3);
  const casas: Casa[] = [];
  const largura = l.x1 - l.x0;
  // Um lote tem uma casa larga, duas estreitas, ou uma casa com um puxadinho
  // mais baixo ao lado.
  const tipo = sorte(1);
  const partes: { w: number; menor: boolean }[] =
    tipo < 0.35
      ? [{ w: largura, menor: false }]
      : tipo < 0.75
        ? [
            { w: largura / 2, menor: false },
            { w: largura / 2, menor: false },
          ]
        : [
            { w: largura * 0.62, menor: false },
            { w: largura * 0.38, menor: true },
          ];
  let x = l.x0;
  partes.forEach(({ w, menor }, i) => {
    const s = (n: number) => sorte(n + i * 20);
    const fundo = 3 + Math.round(s(2) * 4);
    const frente = menor ? 3 + s(3) * 4 : 1.2 + s(3) * 2;
    const prof = ate - de - fundo - frente;
    let andares = 1 + Math.floor(s(4) * 3.4);
    if (menor) andares = Math.max(1, Math.min(andares, 2) - 1);
    if (l.maxAndares) andares = Math.min(andares, l.maxAndares);
    const r = s(5);
    const telhado: Telhado =
      andares >= 3
        ? r < 0.7
          ? "laje"
          : "ferros"
        : r < 0.35
          ? "laje"
          : r < 0.55
            ? "ferros"
            : r < 0.8
              ? "duasAguas"
              : "umaAgua";
    casas.push({
      plano: { x: x + 0.5, y: de + fundo, w: w - 1, d: prof, r: 0 },
      z: l.z,
      andares,
      recuo: telhado === "laje" && andares > 1 && s(6) > 0.6,
      balanco: andares > 1 && s(7) > 0.6,
      telhado,
      caixa: (telhado === "laje" || telhado === "ferros") && s(8) > 0.35,
      antena: s(9) > 0.75,
      tijolo: s(10) > 0.55,
      varanda:
        andares > 1 && s(11) > 0.5 ? 1 + Math.floor(s(12) * (andares - 1)) : -1,
      comercio: !menor && s(13) > 0.7,
      plantas: s(14) > 0.5,
    });
    x += w;
  });
  return casas;
}

/**
 * `andar` é a altura de um pavimento (o padrão é ANDAR); as janelas, portas
 * e toldos acompanham na mesma proporção.
 */
export function casario(
  P: Projection,
  { andar = ANDAR }: { andar?: number } = {},
) {
  const e = andar / ANDAR;
  const at = (p: Point3) => k.iso(p, P);
  const S = (paths: k.SolidPaths, style?: k.SolidStyle) =>
    k.solidSvg(paths, style);
  const L = (d: string, style?: k.LineStyle) => k.lineSvg(d, style);
  const D = (
    points: [number, number][],
    style?: { size?: number; tone?: k.Tone },
  ) => k.dotsSvg(points, style);

  /** Muro de arrimo: fiadas e juntas desencontradas só na parte exposta das faces. */
  function muro(
    x0: number,
    x1: number,
    de: number,
    ate: number,
    h: number,
    frente: number,
    direita: number,
  ) {
    const linhas: string[] = [];
    for (let z = 6, n = 0; z < h - 1; z += 6, n++) {
      const topo = Math.min(z + 6, h);
      if (z > frente) {
        linhas.push(k.segment([x0, ate, z], [x1, ate, z], P));
        for (let x = x0 + 5 + (n % 2) * 5; x < x1 - 1; x += 10)
          linhas.push(k.segment([x, ate, z], [x, ate, topo], P));
      }
      if (z > direita) {
        linhas.push(k.segment([x1, de, z], [x1, ate, z], P));
        for (let y = de + 4 + (n % 2) * 6; y < ate - 1; y += 12)
          linhas.push(k.segment([x1, y, z], [x1, y, topo], P));
      }
    }
    return L(linhas.join(""), { tone: "faint" });
  }

  /** Retângulo desenhado numa face vertical: a da frente (y fixo) ou a lateral (x fixo). */
  function retanguloNaFace(
    face: "y" | "x",
    fixo: number,
    a: number,
    b: number,
    z0: number,
    z1: number,
  ) {
    const p = (t: number, z: number): Point3 =>
      face === "y" ? [t, fixo, z] : [fixo, t, z];
    return k.pathOf(
      k.pointsAt([p(a, z0), p(b, z0), p(b, z1), p(a, z1)], P),
      true,
    );
  }

  /** Vãos espaçados igualmente ao longo de [de, ate]. */
  function vaos(de: number, ate: number, largura: number, passo: number) {
    const n = Math.max(1, Math.floor((ate - de - 2) / passo));
    const folga = (ate - de - n * largura) / (n + 1);
    return Array.from(
      { length: n },
      (_, i) => de + folga + i * (largura + folga),
    );
  }

  /** Face plana preenchida (telhados): o papel, o tom e o contorno. */
  function face(pts: Point3[], tom: "top" | 0 | 1 | 2 | 3) {
    const d = k.pathOf(k.pointsAt(pts, P), true);
    const pintura =
      tom === "top"
        ? `<path class="iso-top" d="${d}"/>`
        : `<path class="iso-shade" data-shade="${tom}" d="${d}"/>`;
    return `<g class="iso-solid"><path class="iso-fill" d="${d}"/>${pintura}${L(d, { tone: "mid" })}</g>`;
  }

  /** Fiadas de tijolo nas duas faces visíveis de um andar. */
  function fiadas(p: Plan, z0: number, z1: number) {
    const linhas: string[] = [];
    for (let z = z0 + 1.2; z < z1 - 0.4; z += 1.2) {
      linhas.push(k.segment([p.x, p.y + p.d, z], [p.x + p.w, p.y + p.d, z], P));
      linhas.push(k.segment([p.x + p.w, p.y, z], [p.x + p.w, p.y + p.d, z], P));
    }
    return L(linhas.join(""), { tone: "faint", className: "tijolo" });
  }

  function casa(c: Casa) {
    const { plano, z, andares } = c;
    const out: string[] = [];
    const depois: string[] = [];
    let zb = z;
    let ultimo = plano;
    for (let a = 0; a < andares; a++) {
      let p: Plan = plano;
      if (c.balanco && a > 0) p = { ...p, d: p.d + BALANCO };
      if (c.recuo && a === andares - 1) p = { ...p, d: plano.d * 0.62 };
      ultimo = p;
      const yf = p.y + p.d;
      const xd = p.x + p.w;
      const molduras: string[] = [];
      const peitoris: string[] = [];
      // Frente: no térreo, porta (ou porta de enrolar); em cima, janelas.
      vaos(p.x, xd, 2.8, 5.6).forEach((x0, i) => {
        if (a === 0 && i === 0) {
          if (c.comercio && p.w > 9) {
            const x1 = Math.min(xd - 1.5, x0 + p.w * 0.6);
            molduras.push(retanguloNaFace("y", yf, x0, x1, zb, zb + 6.6 * e));
            for (let zz = zb + 1.2 * e; zz < zb + 6.4 * e; zz += 1.1 * e)
              peitoris.push(k.segment([x0, yf, zz], [x1, yf, zz], P));
            // Toldo sobre a porta de enrolar.
            depois.push(
              S(
                k.slabOf(
                  { x: x0 - 0.6, y: yf, w: x1 - x0 + 1.2, d: 2.2, r: 0 },
                  zb + 7.2 * e,
                  0.5,
                  P,
                  1,
                ),
                { tone: "mid", crease: "none" },
              ),
            );
          } else {
            molduras.push(
              retanguloNaFace("y", yf, x0, x0 + 2.6, zb, zb + 7 * e),
            );
          }
          return;
        }
        if (a === 0 && c.comercio && x0 < p.x + p.w * 0.7) return;
        // Uma em cada três janelas é alta, de folha dupla.
        const alta = (i + a) % 3 === 2;
        molduras.push(
          retanguloNaFace(
            "y",
            yf,
            x0,
            x0 + 2.8,
            zb + (alta ? 1.2 : 3.4) * e,
            zb + 7.4 * e,
          ),
        );
        if (!alta)
          peitoris.push(
            k.segment(
              [x0 - 0.4, yf, zb + 3.2 * e],
              [x0 + 3.2, yf, zb + 3.2 * e],
              P,
            ),
          );
        else
          peitoris.push(
            k.segment(
              [x0 + 1.4, yf, zb + 1.2 * e],
              [x0 + 1.4, yf, zb + 7.4 * e],
              P,
            ),
          );
      });
      for (const y0 of vaos(p.y, yf, 2.4, 6.5))
        molduras.push(
          retanguloNaFace("x", xd, y0, y0 + 2.4, zb + 3.6 * e, zb + 7.2 * e),
        );
      const textura = c.tijolo ? fiadas(p, zb, zb + andar) : "";
      out.push(
        S(k.slabOf(p, zb, andar, P, 1), {
          tone: "mid",
          className: c.tijolo ? "casa-tijolo" : undefined,
          inner:
            textura +
            L(molduras.join(""), { tone: "lo" }) +
            L(peitoris.join(""), { tone: "mid" }),
        }),
      );
      zb += andar;
      if (a < andares - 1) {
        const proximo = c.balanco ? { ...plano, d: plano.d + BALANCO } : p;
        const laje = {
          x: p.x - 0.3,
          y: p.y,
          w: p.w + 0.6,
          d: Math.max(p.d, proximo.d) + 0.4,
          r: 0,
        };
        out.push(
          S(k.slabOf(laje, zb, LAJE, P, 1), { tone: "mid", crease: "none" }),
        );
        zb += LAJE;
      }
      // Varanda: laje em balanço com guarda-corpo, desenhada depois (fica na frente).
      if (a === c.varanda) {
        const zv = zb - andar - (a < andares - 1 ? LAJE : 0);
        const v: Plan = {
          x: p.x + 1,
          y: yf,
          w: Math.min(p.w - 2, 9),
          d: 2.4,
          r: 0,
        };
        depois.push(
          S(k.slabOf(v, zv, LAJE, P, 1), { tone: "mid", crease: "none" }),
        );
        const grade: string[] = [
          k.segment(
            [v.x, v.y + v.d, zv + 3.6],
            [v.x + v.w, v.y + v.d, zv + 3.6],
            P,
          ),
          k.segment(
            [v.x + v.w, v.y, zv + 3.6],
            [v.x + v.w, v.y + v.d, zv + 3.6],
            P,
          ),
        ];
        for (let x = v.x; x <= v.x + v.w + 0.01; x += 1.2)
          grade.push(k.rise([x, v.y + v.d], zv + LAJE, zv + 3.6, P));
        depois.push(L(grade.join(""), { tone: "lo" }));
      }
    }
    const zt = zb;
    const u = ultimo;
    const x0 = u.x - 0.6;
    const x1 = u.x + u.w + 0.6;
    const y0 = u.y - 0.6;
    const y1 = u.y + u.d + 0.6;
    if (c.telhado === "duasAguas") {
      // Cumeeira ao longo de x; a água da frente com as ondas da telha.
      const hr = 3.2;
      const ym = (y0 + y1) / 2;
      out.push(
        face(
          [
            [x0, y0, zt],
            [x1, y0, zt],
            [x1, ym, zt + hr],
            [x0, ym, zt + hr],
          ],
          1,
        ),
      );
      out.push(
        face(
          [
            [x1, y0, zt],
            [x1, y1, zt],
            [x1, ym, zt + hr],
          ],
          2,
        ),
      );
      const ondas: string[] = [];
      for (let x = x0 + 1.1; x < x1 - 0.4; x += 1.1)
        ondas.push(k.segment([x, ym, zt + hr], [x, y1, zt], P));
      out.push(
        face(
          [
            [x0, ym, zt + hr],
            [x1, ym, zt + hr],
            [x1, y1, zt],
            [x0, y1, zt],
          ],
          "top",
        ) + L(ondas.join(""), { tone: "faint" }),
      );
    } else if (c.telhado === "umaAgua") {
      // Uma água caindo para a frente, alta atrás.
      const hr = 2.6;
      out.push(
        face(
          [
            [x1, y0, zt],
            [x1, y1, zt],
            [x1, y0, zt + hr],
          ],
          2,
        ),
      );
      const ondas: string[] = [];
      for (let x = x0 + 1.1; x < x1 - 0.4; x += 1.1)
        ondas.push(k.segment([x, y0, zt + hr], [x, y1, zt], P));
      out.push(
        face(
          [
            [x0, y0, zt + hr],
            [x1, y0, zt + hr],
            [x1, y1, zt],
            [x0, y1, zt],
          ],
          "top",
        ) + L(ondas.join(""), { tone: "faint" }),
      );
    } else if (c.telhado === "ferros") {
      // Laje nua com os ferros de espera para o próximo andar.
      const ferros: string[] = [];
      const pontos: [number, number][] = [
        ...k.corners(u, 0.8),
        [u.x + u.w / 2, u.y + 0.8],
        [u.x + u.w / 2, u.y + u.d - 0.8],
      ];
      for (const [fx, fy] of pontos)
        ferros.push(k.rise([fx, fy], zt, zt + 3.4, P));
      out.push(L(ferros.join(""), { tone: "lo" }));
    } else {
      // Platibanda: quatro muretas, as de trás primeiro.
      const t = 0.7;
      const muretas: Plan[] = [
        { x: u.x, y: u.y, w: u.w, d: t, r: 0 },
        { x: u.x, y: u.y, w: t, d: u.d, r: 0 },
        { x: u.x + u.w - t, y: u.y, w: t, d: u.d, r: 0 },
        { x: u.x, y: u.y + u.d - t, w: u.w, d: t, r: 0 },
      ];
      for (const m of muretas)
        out.push(
          S(k.slabOf(m, zt, 1.8, P, 1), { tone: "mid", crease: "none" }),
        );
      if (c.plantas && u.w > 8)
        for (const px of [u.x + 2.4, u.x + 5])
          out.push(planta(px, u.y + u.d - 2.2, zt));
    }
    if (c.caixa) {
      const cx = u.x + u.w - 3.4;
      const cy = u.y + 3.4;
      out.push(
        S(
          k.slabOf(
            { x: cx - 2.4, y: cy - 2.4, w: 4.8, d: 4.8, r: 0 },
            zt,
            1,
            P,
            1,
          ),
          { tone: "mid", crease: "none" },
        ),
      );
      out.push(S(k.cylinder(cx, cy, 2.1, zt + 1, 3.2, P, 20), { tone: "mid" }));
      out.push(L(k.ring(cx, cy, 1.2, zt + 4.2, P, 12), { tone: "faint" }));
    }
    if (c.antena) {
      const ax = u.x + 2;
      const ay = u.y + 2;
      const za =
        zt + (c.telhado === "duasAguas" ? 1 : c.telhado === "umaAgua" ? 2 : 0);
      out.push(
        L(
          k.rise([ax, ay], za, za + 8, P) +
            k.segment([ax - 2.4, ay, za + 7], [ax + 2.4, ay, za + 7], P) +
            k.segment([ax - 1.6, ay, za + 5.6], [ax + 1.6, ay, za + 5.6], P),
          { tone: "lo" },
        ),
      );
    }
    // Terraço do andar recuado: guarda-corpo e vasos.
    if (c.recuo) {
      const zr = zt - andar;
      const yb = plano.y + plano.d;
      depois.push(
        L(
          k.segment([plano.x, yb, zr + 3], [plano.x + plano.w, yb, zr + 3], P) +
            k.segment(
              [plano.x + plano.w, ultimo.y + ultimo.d, zr + 3],
              [plano.x + plano.w, yb, zr + 3],
              P,
            ),
          { tone: "lo" },
        ),
      );
      if (c.plantas)
        depois.push(
          planta(plano.x + 2.4, yb - 2, zr),
          planta(plano.x + plano.w - 3, yb - 2, zr),
        );
    }
    return out.join("") + depois.join("");
  }

  /** Vaso com uma planta: o vaso, a copa e um tufo menor por cima. */
  function planta(x: number, y: number, z: number) {
    return [
      S(k.cylinder(x, y, 0.9, z, 1.2, P, 12), { tone: "mid", crease: "none" }),
      S(k.cylinder(x, y, 1.5, z + 1.2, 1.3, P, 16, 0.6), { tone: "mid" }),
      S(k.cylinder(x, y, 0.9, z + 2.5, 0.9, P, 12, 0.4), { tone: "mid" }),
    ].join("");
  }

  return {
    muro,
    casa,
    planta,
    retanguloNaFace,
    vaos,
    face,
    fiadas,
    at,
    S,
    L,
    D,
  };
}
