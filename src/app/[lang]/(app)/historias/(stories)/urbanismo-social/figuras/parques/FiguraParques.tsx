"use client";

import { useEffect, useRef } from "react";
import { ISO_CSS } from "../../anatomia/iso-kit";
import {
  ALTURA,
  CORPO,
  LARGURA,
  NOS_PARQUES,
  PARQUES,
  pessoaSvg,
  translada,
} from "./geometria";

/**
 * Fig. 5: a rede de parques biblioteca. Um trecho de cidade em grade, 6 × 6
 * quarteirões; conforme a rolagem do capítulo, cinco quadras que eram terreno
 * vazio viram, uma de cada vez, parques: o terreno some e entram o chão
 * aceso, as árvores, os bancos e a gente.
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

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg" viewBox="0 0 ${LARGURA} ${ALTURA}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Maquete de um trecho de cidade com 36 quarteirões de casas. Antes, cinco quadras espalhadas são terrenos vazios; depois, viram parques, com árvores, bancos e gente.">${CORPO}</svg>`;

/** Em que trecho da transição cada parque aparece. */
const TROCAS: [number, number][] = PARQUES.map((_, i) => [
  0.04 + i * 0.18,
  0.04 + i * 0.18 + 0.22,
]);

/** Passo de quem anda pelo parque, em unidades por segundo. */
const PASSO = 1.2;

const suave = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Props = {
  /** O capítulo cuja rolagem conduz o antes e depois. */
  capitulo: string;
};

export function FiguraParques({ capitulo }: Props) {
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const svg = el.querySelector("svg")!;
    const grupos = (attr: string) =>
      PARQUES.map((_, i) => [
        ...svg.querySelectorAll<SVGGElement>(`[${attr}="${i}"]`),
      ]);
    const antes = grupos("data-antes");
    const depois = grupos("data-depois");
    const ns = "http://www.w3.org/2000/svg";
    const parado = matchMedia("(prefers-reduced-motion: reduce)");
    const artigo = document.querySelector<HTMLElement>(
      `[data-chapter="${capitulo}"]`,
    );
    // As pessoas ficam numa camada à parte, sobre a cidade: só ela se mexe a
    // cada quadro, e o desenho da cidade (pesado) não precisa ser repintado.
    const camada = document.createElementNS(ns, "svg");
    camada.setAttribute("viewBox", `0 0 ${LARGURA} ${ALTURA}`);
    camada.setAttribute("preserveAspectRatio", "xMidYMid meet");
    camada.setAttribute("class", "iso-svg figura-anatomia__camada");
    camada.setAttribute("aria-hidden", "true");
    el.appendChild(camada);
    const grupoDoParque = PARQUES.map(() => {
      const g = document.createElementNS(ns, "g");
      camada.appendChild(g);
      return g;
    });
    const pessoas = NOS_PARQUES.map((q, i) => {
      const g = document.createElementNS(ns, "g");
      g.innerHTML = pessoaSvg(i);
      grupoDoParque[q.parque].appendChild(g);
      return {
        g,
        ...q,
        comprimento: Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]),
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

    let andado = 0;
    let ultimo = -1;
    const desenha = (dt: number) => {
      andado += dt;
      const e = Math.max(0, Math.min(1, (progresso() - 0.2) / 0.6));
      // A cidade só é tocada quando a rolagem muda.
      if (Math.abs(e - ultimo) > 1e-4) {
        ultimo = e;
        PARQUES.forEach((_, i) => {
          const a = suave(TROCAS[i][0], TROCAS[i][1], e);
          // O terreno vazio sai e o parque entra, com a sua gente.
          for (const g of antes[i]) mostra(g, 1 - a);
          for (const g of depois[i]) mostra(g, a);
          mostra(grupoDoParque[i], a);
        });
      }
      for (const p of pessoas) {
        const ida = p.comprimento
          ? ((andado * PASSO * p.ritmo + p.fase) % (2 * p.comprimento)) /
            p.comprimento
          : 0;
        const f = ida <= 1 ? ida : 2 - ida;
        p.g.setAttribute(
          "transform",
          translada([
            p.a[0] + (p.b[0] - p.a[0]) * f,
            p.a[1] + (p.b[1] - p.a[1]) * f,
            p.a[2],
          ]),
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
      camada.remove();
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
        Fig. 5
      </span>
      <span className="figura-anatomia__canto" data-canto="titulo">
        Uma rede de parques biblioteca
      </span>
    </figure>
  );
}
