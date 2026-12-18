"use client";

import { useEffect, useRef } from "react";
import { ISO_CSS } from "../../anatomia/iso-kit";
import { ALTURA, CORPO, LARGURA, translada } from "./geometria";

/**
 * Fig. 3: o Parque Biblioteca España, antes e depois. A rolagem do capítulo
 * conduz a troca: o terreno vazio no alto da encosta vira praça e os três
 * volumes descem do alto, um de cada vez, do fundo para a frente, até
 * assentarem nos embasamentos.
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

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg" viewBox="0 0 ${LARGURA} ${ALTURA}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Maquete da encosta de Santo Domingo coberta de casas baixas e mato. Antes, no alto, um terreno vazio; depois, uma praça com três volumes facetados, a biblioteca, que se destacam acima do casario.">${CORPO}</svg>`;

/** De quanto alto cada volume desce. */
const SUBIDA = 90;

/** Em que trecho da transição cada volume desce (início, fim), do fundo para a frente. */
const DESCIDAS: [number, number][] = [
  [0.15, 0.5],
  [0.38, 0.73],
  [0.61, 0.96],
];

const suave = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Props = {
  /** O capítulo cuja rolagem conduz o antes e depois. */
  capitulo: string;
};

export function FiguraBiblioteca({ capitulo }: Props) {
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const svg = el.querySelector("svg")!;
    const antes = [...svg.querySelectorAll<SVGGElement>("[data-antes]")];
    const depois = [...svg.querySelectorAll<SVGGElement>("[data-depois]")];
    const volumes = [...svg.querySelectorAll<SVGGElement>("[data-volume]")];
    const artigo = document.querySelector<HTMLElement>(
      `[data-chapter="${capitulo}"]`,
    );

    /** Progresso da rolagem no capítulo: 0 com o topo no meio da tela, 1 com a base. */
    const progresso = () => {
      if (!artigo) return 1;
      const r = artigo.getBoundingClientRect();
      return Math.max(0, Math.min(1, (innerHeight / 2 - r.top) / r.height));
    };

    let ultimo = -1;
    const desenha = () => {
      const e = Math.max(0, Math.min(1, (progresso() - 0.25) / 0.45));
      if (Math.abs(e - ultimo) < 1e-4) return;
      ultimo = e;
      // O terreno vira praça no começo da transição, antes do primeiro volume.
      const praca = suave(0, 0.18, e);
      for (const g of antes) {
        g.setAttribute("opacity", (1 - praca).toFixed(3));
        g.style.display = praca > 0.99 ? "none" : "";
      }
      for (const g of depois) {
        g.setAttribute("opacity", praca.toFixed(3));
        g.style.display = praca < 0.01 ? "none" : "";
      }
      volumes.forEach((g) => {
        const [de, ate] = DESCIDAS[Number(g.dataset.volume)];
        const a = suave(de, ate, e);
        g.setAttribute("opacity", Math.min(1, a * 4).toFixed(3));
        g.setAttribute("transform", translada([0, 0, (1 - a) * SUBIDA]));
        g.style.display = a < 0.001 ? "none" : "";
      });
    };

    let quadro = 0;
    let visivel = false;
    const tique = () => {
      desenha();
      quadro = visivel ? requestAnimationFrame(tique) : 0;
    };
    const obs = new IntersectionObserver((e) => {
      visivel = e[e.length - 1].isIntersecting;
      if (visivel && !quadro) quadro = requestAnimationFrame(tique);
    });
    obs.observe(el);
    desenha();
    return () => {
      obs.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, [capitulo]);

  return (
    <figure className="figura-anatomia iso" data-theme="light">
      <div
        className="figura-anatomia__palco"
        ref={raiz}
        dangerouslySetInnerHTML={{ __html: SVG }}
      />
      <span className="figura-anatomia__canto" data-canto="fig">
        Fig. 3
      </span>
      <span className="figura-anatomia__canto" data-canto="titulo">
        Parque Biblioteca España
      </span>
    </figure>
  );
}
