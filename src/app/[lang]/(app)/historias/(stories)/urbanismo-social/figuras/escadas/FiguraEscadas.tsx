"use client";

import { useEffect, useRef } from "react";
import { ISO_CSS } from "../../anatomia/iso-kit";
import {
  ALTURA,
  BECO,
  CORPO,
  DEGRAU,
  DESCIDA,
  degrausEm,
  LANCES,
  LARGURA,
  NA_PRACA,
  noTrecho,
  pessoaSvg,
  SUBIDA,
  type Trecho,
  translada,
} from "./geometria";

/**
 * Fig. 4: as escadas rolantes da Comuna 13, antes e depois. Antes, a encosta
 * intacta e a subida a pé por um beco, com pouca gente, devagar. A rolagem
 * do capítulo traz a intervenção: o caminho é escavado, os lances descem do
 * alto e se encaixam, um de cada vez, de baixo para cima (cada um começa a
 * andar, com gente, assim que assenta), e por fim surgem as praças do começo
 * e do fim, cheias. Depois, os degraus correm nas duas escadas de cada lance
 * (uma sobe, a outra desce) e as pessoas sobem e descem o zigue-zague.
 */

if (
  typeof document !== "undefined" &&
  !document.getElementById("iso-kit-css")
) {
  const style = document.createElement("style");
  style.id = "iso-kit-css";
  style.textContent = ISO_CSS;
  document.head.appendChild(style);
}

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg" viewBox="0 0 ${LARGURA} ${ALTURA}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Maquete de um trecho de encosta coberto de casas. Antes, a subida é a pé, por um beco com degraus. Depois, cinco lances de escadas rolantes sobem a encosta em zigue-zague, em ângulos diferentes, cada um com uma escada que sobe e outra que desce, entre duas praças cheias de gente.">${CORPO}</svg>`;

/** Quantas pessoas sobem e descem pelas escadas, e quantas sobem a pé pelo beco, antes. */
const N_SOBEM = 24;
const N_DESCEM = 14;
const N_NO_BECO = 7;

/** Velocidades, em unidades por segundo: andando, na escada (a dos degraus) e subindo o beco. */
const ANDA = 2.4;
const NA_ESCADA = 1.8;
const NO_BECO = 0.9;

/** De quanto alto cada lance desce. */
const SUBIDA_DO_LANCE = 40;

/** Na transição: quando o terreno é escavado, quando cada lance desce (de baixo para cima) e quando as praças aparecem. */
const ESCAVA: [number, number] = [0, 0.14];
const DESCIDAS: [number, number][] = LANCES.map((_, i) => [
  0.12 + i * 0.14,
  0.12 + i * 0.14 + 0.2,
]);
const PRACAS: [number, number] = [0.82, 1];

const comprimento = (c: Trecho[]) => c.reduce((s, t) => s + t.comprimento, 0);

const suave = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Props = {
  /** O capítulo cuja rolagem conduz o antes e depois. */
  capitulo: string;
};

export function FiguraEscadas({ capitulo }: Props) {
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const svg = el.querySelector("svg")!;
    const todos = (sel: string) => [...svg.querySelectorAll<SVGGElement>(sel)];
    const antes = todos("[data-antes]");
    const lances = LANCES.map((_, i) => todos(`[data-lance="${i}"]`));
    const patamares = LANCES.map((_, i) => todos(`[data-patamar="${i + 1}"]`));
    const pracas = todos("[data-praca]");
    const degraus: { path: SVGPathElement; i: number; j: number; e: 0 | 1 }[] =
      [];
    LANCES.forEach((l, i) => {
      for (let j = 0; j < l.pecas; j++)
        for (const e of [0, 1] as const)
          degraus.push({
            path: svg.querySelector<SVGPathElement>(
              `[data-degraus="${i}-${j}-${e}"]`,
            )!,
            i,
            j,
            e,
          });
    });
    const vagas = new Map<string, Element>();
    svg
      .querySelectorAll("[data-pessoas]")
      .forEach((g) => vagas.set(g.getAttribute("data-pessoas")!, g));
    const ns = "http://www.w3.org/2000/svg";
    const parado = matchMedia("(prefers-reduced-motion: reduce)");
    const artigo = document.querySelector<HTMLElement>(
      `[data-chapter="${capitulo}"]`,
    );
    const ultimoPatamar = LANCES.length;

    // Cada pessoa das escadas: o caminho, em que trecho está e quanto já andou nele.
    const cria = (caminho: Trecho[], n: number, desloca: number) =>
      Array.from({ length: n }, (_, i) => {
        const g = document.createElementNS(ns, "g");
        g.innerHTML = pessoaSvg(i + desloca);
        let resto = ((i + 0.5) / n) * comprimento(caminho);
        let t = 0;
        while (t < caminho.length - 1 && resto > caminho[t].comprimento)
          resto -= caminho[t++].comprimento;
        return {
          g,
          caminho,
          t,
          d: Math.min(resto, caminho[t].comprimento),
          ritmo: 0.85 + ((i * 37) % 10) / 33,
        };
      });
    const pessoas = [
      ...cria(SUBIDA, N_SOBEM, 0),
      ...cria(DESCIDA, N_DESCEM, 5),
    ];
    // Quem fica nas praças do começo e do fim.
    const naPraca = NA_PRACA.map((q, i) => {
      const g = document.createElementNS(ns, "g");
      g.innerHTML = pessoaSvg(i + 11);
      vagas.get(`l-${q.patamar}`)?.appendChild(g);
      return {
        g,
        ...q,
        comprimento: Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]),
      };
    });
    // Antes: quem sobe a pé pelo beco, espalhado ao longo dele.
    const noBeco = Array.from({ length: N_NO_BECO }, (_, i) => {
      const g = document.createElementNS(ns, "g");
      g.innerHTML = pessoaSvg(i + 3);
      return {
        g,
        s: ((i + 0.3) / N_NO_BECO) * (BECO.length - 1),
        ritmo: 0.7 + ((i * 29) % 10) / 25,
      };
    });

    /** Progresso da rolagem no capítulo: 0 com o topo no meio da tela, 1 com a base. */
    const progresso = () => {
      if (!artigo) return 1;
      const r = artigo.getBoundingClientRect();
      return Math.max(0, Math.min(1, (innerHeight / 2 - r.top) / r.height));
    };
    const mostra = (g: SVGGElement, o: number) => {
      g.setAttribute("opacity", o.toFixed(3));
      g.style.display = o < 0.01 ? "none" : "";
    };

    let fase = 0;
    let andado = 0;
    const desenha = (dt: number) => {
      andado += dt;
      const e = Math.max(0, Math.min(1, (progresso() - 0.2) / 0.6));
      const escava = suave(ESCAVA[0], ESCAVA[1], e);
      for (const g of antes) mostra(g, 1 - escava);
      // Cada lance desce e assenta; o patamar onde ele termina chega junto.
      const assentou = DESCIDAS.map(([a, b]) => suave(a, b, e));
      lances.forEach((gs, i) => {
        const a = assentou[i];
        for (const g of gs) {
          mostra(g, Math.min(1, a * 3));
          g.setAttribute(
            "transform",
            translada([0, 0, (1 - a) * SUBIDA_DO_LANCE]),
          );
        }
        for (const g of patamares[i]) mostra(g, a);
      });
      const praca = suave(PRACAS[0], PRACAS[1], e);
      for (const g of pracas) mostra(g, praca);

      for (const q of naPraca) {
        // Vai e vem entre os dois pontos; quem está parado fica no lugar.
        const ida = q.comprimento
          ? ((andado * ANDA * 0.5 * q.ritmo + q.fase) % (2 * q.comprimento)) /
            q.comprimento
          : 0;
        const f = ida <= 1 ? ida : 2 - ida;
        q.g.setAttribute(
          "transform",
          translada([
            q.a[0] + (q.b[0] - q.a[0]) * f,
            q.a[1] + (q.b[1] - q.a[1]) * f,
            q.a[2],
          ]),
        );
        q.g.setAttribute("opacity", praca.toFixed(3));
      }

      // Antes: a subida devagar pelo beco, de ponta a ponta, recomeçando embaixo.
      for (const b of noBeco) {
        b.s = (b.s + (dt * NO_BECO * b.ritmo) / 3) % (BECO.length - 1);
        const k = Math.floor(b.s);
        const f = b.s - k;
        const [p, q] = [BECO[k], BECO[k + 1]];
        const alvo = vagas.get(`a-${k}`);
        if (alvo && b.g.parentNode !== alvo) alvo.appendChild(b.g);
        b.g.setAttribute(
          "transform",
          translada([
            p[0] + (q[0] - p[0]) * f,
            p[1] + (q[1] - p[1]) * f,
            p[2] + (q[2] - p[2]) * f,
          ]),
        );
      }

      fase = (fase + dt * NA_ESCADA) % (DEGRAU * 1000);
      for (const { path, i, j, e: lado } of degraus)
        if (assentou[i] > 0.01)
          path.setAttribute("d", degrausEm(i, j, lado, fase));
      for (const p of pessoas) {
        let tempo = dt;
        while (tempo > 0) {
          const trecho = p.caminho[p.t];
          // Na escada, a pessoa vai parada com os degraus; nos patamares, anda no seu ritmo.
          const v = trecho.lance >= 0 ? NA_ESCADA : ANDA * p.ritmo;
          const falta = (trecho.comprimento - p.d) / v;
          if (tempo < falta) {
            p.d += tempo * v;
            tempo = 0;
          } else {
            tempo -= falta;
            p.d = 0;
            p.t = (p.t + 1) % p.caminho.length;
          }
        }
        const trecho = p.caminho[p.t];
        const { p: ponto, vaga } = noTrecho(
          trecho,
          trecho.comprimento ? p.d / trecho.comprimento : 0,
        );
        const alvo = vagas.get(vaga);
        if (alvo && p.g.parentNode !== alvo) alvo.appendChild(p.g);
        p.g.setAttribute("transform", translada(ponto));
        // Só aparece onde o caminho já existe: no lance assentado, no patamar que chegou com ele, nas praças.
        const pronto =
          trecho.lance >= 0
            ? assentou[trecho.lance]
            : trecho.patamar === 0 || trecho.patamar === ultimoPatamar
              ? praca
              : assentou[trecho.patamar - 1];
        // E aparece no começo do caminho e some no fim.
        const ponta =
          p.t === 0
            ? p.d / 5
            : p.t === p.caminho.length - 1
              ? (trecho.comprimento - p.d) / 5
              : 1;
        p.g.setAttribute(
          "opacity",
          Math.max(0, Math.min(1, ponta, pronto > 0.98 ? 1 : 0)).toFixed(3),
        );
      }
    };

    let quadro = 0;
    let antesT = 0;
    let visivel = false;
    const tique = (agora: number) => {
      const dt =
        antesT && !parado.matches
          ? Math.min((agora - antesT) / 1000, 1 / 20)
          : 0;
      antesT = agora;
      desenha(dt);
      quadro = visivel ? requestAnimationFrame(tique) : 0;
    };
    const obs = new IntersectionObserver((e) => {
      visivel = e[e.length - 1].isIntersecting;
      if (visivel && !quadro) {
        antesT = 0;
        quadro = requestAnimationFrame(tique);
      }
    });
    obs.observe(el);
    desenha(0);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(quadro);
      pessoas.forEach((p) => p.g.remove());
      naPraca.forEach((q) => q.g.remove());
      noBeco.forEach((b) => b.g.remove());
    };
  }, [capitulo]);

  return (
    <figure
      className="figura-anatomia figura-anatomia--recorte iso"
      data-theme="light"
    >
      <div
        className="figura-anatomia__palco"
        ref={raiz}
        dangerouslySetInnerHTML={{ __html: SVG }}
      />
      <span className="figura-anatomia__canto" data-canto="fig">
        Fig. 4
      </span>
      <span className="figura-anatomia__canto" data-canto="titulo">
        Escadas rolantes da Comuna 13
      </span>
    </figure>
  );
}
