"use client";

import { useEffect, useRef } from "react";
import { ISO_CSS } from "../../anatomia/iso-kit";
import {
  ALTURA,
  CORPO,
  LARGURA,
  naRota,
  PESSOAS,
  pessoaSvg,
  translada,
  vagaDe,
} from "./geometria";

/**
 * Fig. 2: uma ponte do PUI, antes e depois. A rolagem do capítulo conduz a
 * troca: na primeira parte a grade fecha as margens e cada um fica do seu
 * lado; conforme o leitor avança, a grade sai, a ponte desce para o lugar, as
 * pracinhas aparecem e metade das pessoas passa a atravessar.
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

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg" viewBox="0 0 ${LARGURA} ${ALTURA}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Maquete de um córrego entre dois bairros. Antes, uma grade fecha cada margem e as pessoas ficam do seu lado; depois, uma ponte de pedestres liga as margens, com pracinhas nas cabeceiras, e as pessoas atravessam.">${CORPO}</svg>`;

const PESSOAS_SVG = PESSOAS.map((_, i) => pessoaSvg(i));

/** Passo das pessoas, em unidades por segundo (≈ 1,2 m/s). */
const PASSO = 2.4;

/** Quanto a ponte sobe antes de descer para o lugar. */
const SUBIDA_DA_PONTE = 40;

const suave = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Props = {
  /** O capítulo cuja rolagem conduz o antes e depois. */
  capitulo: string;
};

export function FiguraPonte({ capitulo }: Props) {
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const svg = el.querySelector("svg")!;
    const antes = [...svg.querySelectorAll<SVGGElement>("[data-antes]")];
    const depois = [...svg.querySelectorAll<SVGGElement>("[data-depois]")];
    const ponte = [...svg.querySelectorAll<SVGGElement>("[data-ponte]")];
    const vagas = new Map<string, Element>();
    svg
      .querySelectorAll("[data-pessoas]")
      .forEach((g) => vagas.set(g.getAttribute("data-pessoas")!, g));
    const ns = "http://www.w3.org/2000/svg";
    const pessoas = PESSOAS_SVG.map((html) => {
      const g = document.createElementNS(ns, "g");
      g.innerHTML = html;
      return g;
    });
    const artigo = document.querySelector<HTMLElement>(
      `[data-chapter="${capitulo}"]`,
    );
    const parado = matchMedia("(prefers-reduced-motion: reduce)");
    let andado = 0;

    /** Progresso da rolagem no capítulo: 0 com o topo no meio da tela, 1 com a base. */
    const progresso = () => {
      if (!artigo) return 1;
      const r = artigo.getBoundingClientRect();
      return Math.max(0, Math.min(1, (innerHeight / 2 - r.top) / r.height));
    };

    const desenha = () => {
      const e = suave(0.3, 0.62, progresso());
      for (const g of antes) {
        g.setAttribute("opacity", (1 - e).toFixed(3));
        g.style.display = e > 0.99 ? "none" : "";
      }
      for (const g of depois) {
        g.setAttribute("opacity", e.toFixed(3));
        g.style.display = e < 0.01 ? "none" : "";
      }
      // A ponte desce e assenta na primeira metade da transição; só então as
      // pessoas começam a atravessar.
      const assenta = Math.min(1, e * 2);
      for (const g of ponte) {
        g.setAttribute("opacity", assenta.toFixed(3));
        g.setAttribute(
          "transform",
          translada([0, 0, (1 - assenta) * SUBIDA_DA_PONTE]),
        );
        g.style.display = e < 0.01 ? "none" : "";
      }
      // As pessoas trocam de rota no meio da transição; somem e voltam ali.
      const depoisJa = e >= 0.5;
      const opacidade = Math.min(1, Math.abs(e - 0.5) * 6);
      pessoas.forEach((g, i) => {
        const { antes: ra, depois: rd, fase, ritmo } = PESSOAS[i];
        const [x, y, z] = naRota(depoisJa ? rd : ra, andado * ritmo + fase);
        const alvo = vagas.get(vagaDe(x, y));
        if (alvo && g.parentNode !== alvo) alvo.appendChild(g);
        g.setAttribute("transform", translada([x, y, z]));
        g.setAttribute("opacity", opacidade.toFixed(3));
      });
    };

    let quadro = 0;
    let antesT = 0;
    let visivel = false;
    const tique = (agora: number) => {
      const dt = antesT ? Math.min((agora - antesT) / 1000, 1 / 20) : 0;
      antesT = agora;
      if (!parado.matches) andado += dt * PASSO;
      desenha();
      quadro = visivel ? requestAnimationFrame(tique) : 0;
    };
    const anda = () => {
      if (!quadro && visivel) {
        antesT = 0;
        quadro = requestAnimationFrame(tique);
      }
    };
    const obs = new IntersectionObserver((e) => {
      visivel = e[e.length - 1].isIntersecting;
      anda();
    });
    obs.observe(el);
    desenha();
    return () => {
      obs.disconnect();
      cancelAnimationFrame(quadro);
      pessoas.forEach((g) => g.remove());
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
        Fig. 2
      </span>
      <span className="figura-anatomia__canto" data-canto="titulo">
        Uma ponte do PUI
      </span>
    </figure>
  );
}
