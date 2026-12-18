"use client";

import { useEffect, useRef } from "react";
import { ISO_CSS } from "../../anatomia/iso-kit";
import {
  ALTURA,
  CORPO,
  cabineSvg,
  INICIO_JORNADA,
  jornadaNoTempo,
  LARGURA,
  N_CABINES,
  posicaoNoTempo,
  RODAS,
  raiosDaRoda,
  translada,
  VOLTA,
  W,
} from "./geometria";

/**
 * O Metrocable como maquete (método Anatomy). O cabo corre sempre na mesma
 * velocidade e as rodas giram com ele. As cabines vão presas ao cabo no vão;
 * nas estações se soltam, desaceleram no trilho, contornam a roda e voltam a
 * prender no cabo.
 *
 * A integração com o metrô é contada pelo rosa: o trem chega com o vagão do
 * passageiro aceso; na estação o rosa passa, numa transição curta, para a
 * cabine que está embarcando; ela sobe e desce o morro, e embaixo o rosa volta
 * para o trem, que parte.
 */

// O CSS do kit entra uma vez na página.
if (
  typeof document !== "undefined" &&
  !document.getElementById("iso-kit-css")
) {
  const style = document.createElement("style");
  style.id = "iso-kit-css";
  style.textContent = ISO_CSS;
  document.head.appendChild(style);
}

/** Cada cabine tem as duas versões, cinza e acesa; a jornada escolhe qual aparece. */
const CABINE_CINZA = cabineSvg(false);
const CABINE_ACESA = cabineSvg(true);

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg" viewBox="0 0 ${LARGURA} ${ALTURA}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Maquete do Metrocable integrado ao metrô: o vagão em rosa chega à estação do vale, o destaque passa para uma cabine, que sobe o morro e desce de volta, e então volta para o trem, que segue viagem.">${CORPO}</svg>`;

/** Mostra a versão acesa por cima da cinza, com a opacidade da transição. */
function acende(el: SVGGElement, rosa: number) {
  el.style.display = rosa > 0.001 ? "" : "none";
  el.style.opacity = rosa >= 0.999 ? "" : rosa.toFixed(3);
}

/** Velocidade do cabo, em unidades do mundo por segundo. */
const VELOCIDADE = 14;

/** Intervalo entre cabines, em tempo: assim elas se aproximam nas estações sem se encostar. */
const INTERVALO = VOLTA / N_CABINES;

export function FiguraMetrocable() {
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const svg = el.querySelector("svg")!;
    const vagas = new Map<string, Element>();
    svg
      .querySelectorAll("[data-fila]")
      .forEach((g) =>
        vagas.set(
          `${g.getAttribute("data-fila")}:${g.getAttribute("data-lado")}${g.hasAttribute("data-frente") ? ":f" : ""}`,
          g,
        ),
      );
    const raios = RODAS.map((r) => ({
      ...r,
      el: svg.querySelector(`.raios-${r.yc}`),
    }));
    const ns = "http://www.w3.org/2000/svg";
    const cabines = Array.from({ length: N_CABINES }, () => {
      const g = document.createElementNS(ns, "g");
      // A acesa fica por cima da cinza; a opacidade dela faz a transição.
      g.innerHTML = `<g>${CABINE_CINZA}</g><g style="display:none">${CABINE_ACESA}</g>`;
      return { g, acesa: g.lastElementChild as SVGGElement, rosa: 0 };
    });

    // O trem e as suas duas versões.
    const trem = svg.querySelector<SVGGElement>("[data-trem]");
    const tremRosa = svg.querySelector<SVGGElement>("[data-trem-rosa]");

    // τ: o relógio do cabo, em unidades de comprimento (o cabo anda 1 por unidade).
    let tau = INICIO_JORNADA;
    const parado = matchMedia("(prefers-reduced-motion: reduce)");

    const desenha = () => {
      const jornada = jornadaNoTempo(tau);

      // A cabine i está INTERVALO atrás da anterior.
      cabines.forEach((c, i) => {
        const { p, lado, fila } = posicaoNoTempo(tau - i * INTERVALO);
        // Dentro da estação, a cabine mais perto do leitor que o centro da roda
        // vai para a vaga desenhada depois da roda.
        const roda = p[1] > 0 ? RODAS[0] : RODAS[1];
        const chave = `${fila}:${lado}`;
        const alvo =
          (p[1] > roda.yc && vagas.get(`${chave}:f`)) || vagas.get(chave);
        if (alvo && c.g.parentNode !== alvo) alvo.appendChild(c.g);
        c.g.setAttribute("transform", translada(p));
        const rosa = jornada.cabine === i ? jornada.rosaNaCabine : 0;
        if (rosa !== c.rosa) {
          c.rosa = rosa;
          acende(c.acesa, rosa);
        }
      });

      // O trem: some quando não está na linha; anda ao longo de x.
      if (trem && tremRosa) {
        trem.style.display = jornada.trem === null ? "none" : "";
        if (jornada.trem !== null)
          trem.setAttribute("transform", translada([jornada.trem, 0, 0]));
        acende(tremRosa, jornada.rosaNoTrem);
      }

      // As rodas giram com o cabo: um arco de τ no aro é um ângulo de τ / W.
      for (const r of raios)
        r.el?.setAttribute("d", raiosDaRoda(r.yc, r.z, -tau / W));
    };

    let quadro = 0;
    let antes = 0;
    let visivelNaTela = false;
    const tique = (agora: number) => {
      const dt = antes ? Math.min((agora - antes) / 1000, 1 / 20) : 0;
      antes = agora;
      tau += dt * VELOCIDADE;
      desenha();
      quadro =
        visivelNaTela && !parado.matches ? requestAnimationFrame(tique) : 0;
    };
    const anda = () => {
      if (!quadro && visivelNaTela && !parado.matches) {
        antes = 0;
        quadro = requestAnimationFrame(tique);
      }
    };
    const obs = new IntersectionObserver((e) => {
      visivelNaTela = e[e.length - 1].isIntersecting;
      anda();
    });
    obs.observe(el);
    desenha();
    return () => {
      obs.disconnect();
      cancelAnimationFrame(quadro);
      cabines.forEach((c) => c.g.remove());
    };
  }, []);

  return (
    <figure className="figura-anatomia iso" data-theme="light">
      <div
        className="figura-anatomia__palco"
        ref={raiz}
        dangerouslySetInnerHTML={{ __html: SVG }}
      />
      <span className="figura-anatomia__canto" data-canto="fig">
        Fig. 1
      </span>
      <span className="figura-anatomia__canto" data-canto="titulo">
        Metrocable · linha K
      </span>
    </figure>
  );
}
