import type { Plan, Point3, Projection } from "../../anatomia/iso-kit";
import * as k from "../../anatomia/iso-kit";

/**
 * Árvore de rua a traço, como nas pranchas de arquitetura: a grelha no chão
 * (no plano do piso) e, de pé, um desenho chapado de frente para o leitor:
 * tronco que afina, galhos que se ramificam e a copa feita de contornos
 * irregulares de folhagem, cinza-claros e translúcidos. Desenhada em 100
 * unidades de altura (base em 0, para cima negativo) e escalada para ~9 m.
 * No mato, sem a grelha. O modelo 0 é a árvore de copa; os outros estão em
 * `outroModelo`.
 */
export function arvores(P: Projection) {
  const at = (p: Point3) => k.iso(p, P);
  const L = (d: string, style?: k.LineStyle) => k.lineSvg(d, style);
  return function arvore(
    x: number,
    y: number,
    z: number,
    comGrelha = true,
    modelo = 0,
  ) {
    const out: string[] = [];
    let semente = Math.abs(Math.round(x * 131 + y * 71)) + 7;
    const rnd = () => {
      semente = (semente * 16807) % 2147483647;
      return (semente - 1) / 2147483646;
    };
    const grelha: Plan = { x: x - 2.6, y: y - 2.6, w: 5.2, d: 5.2, r: 0 };
    if (comGrelha)
      out.push(
        L(
          k.planOutline(grelha, z, P, 1) +
            k.planOutline(k.insetPlan(grelha, 0.8), z, P, 1),
          { tone: "lo" },
        ),
      );

    if (modelo !== 0)
      return (
        out.join("") +
        outroModelo(modelo, rnd, at([x, y, z]), k.screenRise(19, P) / 100)
      );
    const galhos: string[] = [];
    const pontas: [number, number, number][] = [];
    // Tronco: duas linhas que afinam até a forquilha.
    const forquilha: [number, number] = [(rnd() - 0.5) * 3, -34];
    const tronco = `M-2.4 0L${n(forquilha[0] - 1)} ${forquilha[1]}M2.4 0L${n(forquilha[0] + 1)} ${forquilha[1]}`;
    // Galhos: cada um se divide em dois ou três, mais curtos e mais finos.
    const ramo = (
      px: number,
      py: number,
      angulo: number,
      comp: number,
      nivel: number,
    ) => {
      const qx = px + Math.cos(angulo) * comp;
      const qy = py + Math.sin(angulo) * comp;
      const mx = (px + qx) / 2 + (rnd() - 0.5) * comp * 0.2;
      const my = (py + qy) / 2 + (rnd() - 0.5) * comp * 0.2;
      galhos.push(`M${n(px)} ${n(py)}Q${n(mx)} ${n(my)} ${n(qx)} ${n(qy)}`);
      if (nivel >= 3 || comp < 6) {
        pontas.push([qx, qy, 9 + rnd() * 5]);
        return;
      }
      if (nivel >= 1)
        pontas.push([
          (px + qx) / 2 + (rnd() - 0.5) * 6,
          (py + qy) / 2,
          8 + rnd() * 5,
        ]);
      const filhos = 2 + (rnd() > 0.6 ? 1 : 0);
      for (let i = 0; i < filhos; i++) {
        const abre = (i - (filhos - 1) / 2) * (0.45 + rnd() * 0.2);
        // Os galhos tendem a subir: o ângulo puxa de volta para a vertical.
        const sobe = angulo + abre + (rnd() - 0.5) * 0.2;
        ramo(
          qx,
          qy,
          sobe + (-Math.PI / 2 - sobe) * 0.15,
          comp * (0.66 + rnd() * 0.12),
          nivel + 1,
        );
      }
    };
    // Galhos principais bem verticais: a copa sobe em vez de abrir em guarda-chuva.
    for (const a of [-2.15, -1.57, -0.99])
      ramo(
        forquilha[0],
        forquilha[1],
        a + (rnd() - 0.5) * 0.2,
        22 + rnd() * 6,
        0,
      );

    // Folhagem: contornos irregulares em volta das pontas dos galhos.
    const folhas: string[] = [];
    const tracos: string[] = [];
    for (const [cx, cy, r] of pontas) {
      const lados = 11 + Math.floor(rnd() * 5);
      const pts: string[] = [];
      for (let i = 0; i < lados; i++) {
        const a = (i / lados) * Math.PI * 2;
        const rr = r * (0.72 + rnd() * 0.45);
        pts.push(
          `${n(cx + Math.cos(a) * rr)} ${n(cy + Math.sin(a) * rr * 0.86)}`,
        );
      }
      folhas.push(`M${pts.join("L")}Z`);
      // Rabiscos de folhas por dentro do contorno.
      for (let i = 0; i < 4; i++) {
        const ax = cx + (rnd() - 0.5) * r * 1.1;
        const ay = cy + (rnd() - 0.5) * r * 0.9;
        tracos.push(
          `M${n(ax)} ${n(ay)}l${n((rnd() - 0.5) * 4)} ${n(-1 - rnd() * 2)}`,
        );
      }
    }
    const [ox, oy] = at([x, y, z]);
    const escala = k.screenRise(19, P) / 100;
    out.push(
      `<g class="arvore-traco" transform="translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${escala.toFixed(4)})">` +
        `<path class="arvore-folhas" d="${folhas.join("")}"/>` +
        `<path class="arvore-galhos" d="${tronco}${galhos.join("")}"/>` +
        `<path class="arvore-tracos" d="${tracos.join("")}"/></g>`,
    );
    return out.join("");
  };
}

const n = (v: number) => v.toFixed(1);

/**
 * Os outros modelos, no mesmo traço e na mesma escala (100 unidades ≈ 9 m):
 * 1, a palmeira, de tronco fino levemente curvo e folhas em leque caindo;
 * 2 e 3, só a galhada, numa trama fina de ramos: a 2 alta e ereta, a 3
 * larga, com as pontas caindo.
 */
function outroModelo(
  modelo: number,
  rnd: () => number,
  [ox, oy]: [number, number],
  escala: number,
) {
  const folhas: string[] = [];
  const galhos: string[] = [];
  const tracos: string[] = [];
  let extra: string[] = [];
  if (modelo === 1) {
    const topo: [number, number] = [(rnd() - 0.5) * 16, -112 - rnd() * 14];
    const curva = (rnd() - 0.5) * 18;
    galhos.push(
      `M-1.6 0Q${n(curva - 1)} ${n(topo[1] / 2)} ${n(topo[0] - 0.8)} ${n(topo[1])}M1.6 0Q${n(curva + 1)} ${n(topo[1] / 2)} ${n(topo[0] + 0.8)} ${n(topo[1])}`,
    );
    // Anéis do tronco.
    for (let t = 0.1; t < 0.95; t += 0.09) {
      const yy = topo[1] * t;
      const xx = 2 * (1 - t) * t * curva + t * t * topo[0];
      tracos.push(`M${n(xx - 1.4)} ${n(yy)}l2.8 0`);
    }
    const nf = 8 + Math.floor(rnd() * 3);
    for (let i = 0; i < nf; i++) {
      const a =
        -Math.PI / 2 +
        (i / (nf - 1) - 0.5) * Math.PI * 1.7 +
        (rnd() - 0.5) * 0.2;
      const comp = 26 + rnd() * 12;
      const qx = topo[0] + Math.cos(a) * comp * 0.6;
      const qy = topo[1] + Math.sin(a) * comp * 0.5 - 8;
      const px = topo[0] + Math.cos(a) * comp;
      const py = topo[1] + Math.sin(a) * comp * 0.4 + comp * 0.45;
      galhos.push(
        `M${n(topo[0])} ${n(topo[1])}Q${n(qx)} ${n(qy)} ${n(px)} ${n(py)}`,
      );
      // Folha: um fuso em volta da nervura, com os folíolos riscados.
      const lx = (qx - topo[0]) * 0.25;
      folhas.push(
        `M${n(topo[0])} ${n(topo[1])}Q${n(qx - lx)} ${n(qy - 5)} ${n(px)} ${n(py)}Q${n(qx + lx)} ${n(qy + 5)} ${n(topo[0])} ${n(topo[1])}Z`,
      );
      for (let s = 0.3; s < 0.95; s += 0.13) {
        const sx =
          (1 - s) * (1 - s) * topo[0] + 2 * (1 - s) * s * qx + s * s * px;
        const sy =
          (1 - s) * (1 - s) * topo[1] + 2 * (1 - s) * s * qy + s * s * py;
        tracos.push(
          `M${n(sx)} ${n(sy)}l${n((rnd() - 0.5) * 3)} ${n(2 + rnd() * 2)}`,
        );
      }
    }
  } else {
    // Só galhada, como nas pranchas: tronco, galhos e uma trama fina de
    // ramos, sem contorno de folhagem. A 2 é alta e ereta; a 3, larga, com
    // as pontas caindo.
    const ereta = modelo === 2;
    // Os ramos finos vão num traço próprio, mais fino que os galhos.
    const ramos: string[] = [];
    extra = ramos;
    const inclina = (rnd() - 0.5) * 6;
    const forquilha: [number, number] = [
      inclina,
      ereta ? -34 - rnd() * 8 : -24 - rnd() * 6,
    ];
    galhos.push(
      `M-1.6 0Q${n(inclina * 0.2 - 1)} ${n(forquilha[1] / 2)} ${n(forquilha[0] - 0.8)} ${n(forquilha[1])}M1.6 0Q${n(inclina * 0.2 + 1)} ${n(forquilha[1] / 2)} ${n(forquilha[0] + 0.8)} ${n(forquilha[1])}`,
    );
    // Cada galho segue em frente (a continuação, que entorta um pouco) e
    // solta ramos laterais pelo caminho, cada vez mais curtos: a trama fica
    // espalhada por toda a copa, não só nas pontas.
    const ramo = (
      px: number,
      py: number,
      angulo: number,
      comp: number,
      nivel: number,
    ) => {
      const qx = px + Math.cos(angulo) * comp;
      const qy = py + Math.sin(angulo) * comp;
      if (nivel < 3) galhos.push(`M${n(px)} ${n(py)}L${n(qx)} ${n(qy)}`);
      else ramos.push(`M${n(px)} ${n(py)}L${n(qx)} ${n(qy)}`);
      if (nivel >= 9 || comp < 1.4) return;
      // A ereta puxa para cima; na larga, as pontas finas pendem.
      const puxa = ereta
        ? (-Math.PI / 2 - angulo) * 0.1
        : nivel >= 6
          ? (Math.PI / 2 - angulo) * 0.05
          : (-Math.PI / 2 - angulo) * 0.04;
      ramo(
        qx,
        qy,
        angulo + (rnd() - 0.5) * 0.4 + puxa,
        comp * (0.84 + rnd() * 0.06),
        nivel + 1,
      );
      if (rnd() < (nivel < 2 ? 0.95 : 0.8)) {
        const lado = rnd() < 0.5 ? -1 : 1;
        const abre = (ereta ? 0.45 : 0.7) + rnd() * 0.4;
        ramo(
          qx,
          qy,
          angulo + lado * abre + puxa,
          comp * (nivel < 3 ? 0.82 : 0.7),
          nivel + 1,
        );
      }
    };
    // O tronco sobe até a forquilha; dali saem a guia e dois ou três galhos.
    ramo(
      forquilha[0],
      forquilha[1],
      -Math.PI / 2 + (rnd() - 0.5) * 0.2,
      ereta ? 13 : 9.5,
      0,
    );
    const abertos = ereta ? [-0.4, 0.4] : [-0.85, 0.85, (rnd() - 0.5) * 0.6];
    for (const a of abertos)
      ramo(
        forquilha[0],
        forquilha[1],
        -Math.PI / 2 + a + (rnd() - 0.5) * 0.2,
        ereta ? 9.5 : 9.5,
        1,
      );
  }
  return (
    `<g class="arvore-traco" transform="translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${escala.toFixed(4)})">` +
    `<path class="arvore-folhas" d="${folhas.join("")}"/>` +
    `<path class="arvore-galhos" d="${galhos.join("")}"/>` +
    `<path class="arvore-tracos" d="${tracos.join("")}"/>` +
    (extra.length ? `<path class="arvore-ramos" d="${extra.join("")}"/>` : "") +
    "</g>"
  );
}
