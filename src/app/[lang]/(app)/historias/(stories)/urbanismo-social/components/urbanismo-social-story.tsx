"use client";

import { LngLat } from "maplibre-gl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MapRef } from "react-map-gl/maplibre";

import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";

import "../urbanismo-social.css";
import { CHAPTERS, type Chapter, COVER_CAMERA } from "../config/chapters";
import { FiguraBiblioteca } from "../figuras/biblioteca/FiguraBiblioteca";
import { FiguraEscadas } from "../figuras/escadas/FiguraEscadas";
import { FiguraMetrocable } from "../figuras/metrocable/FiguraMetrocable";
import { FiguraParques } from "../figuras/parques/FiguraParques";
import { FiguraPonte } from "../figuras/ponte/FiguraPonte";
import { useActiveChapter } from "../hooks/useActiveChapter";
import { useSmoothScroll } from "../hooks/useSmoothScroll";
import { Conclusao } from "./Conclusao";
import { Cover } from "./Cover";
import { Credits } from "./Credits";
import { Fontes } from "./Fontes";
import { Introducao } from "./Introducao";
import { MapCanvas } from "./MapCanvas";
import { OutrosExemplos } from "./OutrosExemplos";
import { Scrolly } from "./Scrolly";
import { UrbanismoSocial } from "./UrbanismoSocial";

/** Lista vazia estável: evita reaplicar as camadas a cada render da capa. */
const NENHUM = [] as const;

/** Abaixo desta largura o cartão ocupa a tela toda e fica bem mais alto. */
const TELA_ESTREITA = "(max-width: 720px)";

/** Altura do alvo da câmera no desktop, em fração da tela (0,5 = centro). */
const ALVO_DESKTOP = 0.36;

/**
 * No celular o cartão come a faixa de baixo; o alvo fica na área livre acima
 * dele. Preferimos ~34% da tela (perto do desktop). A fração antiga (0,67 da
 * faixa livre) deixava a rede colada no topo — e o pitch empurra ainda mais
 * a cena para cima.
 */
const ALVO_ESTREITA = 0.34;

/**
 * Onde a câmera põe o lugar do capítulo na tela. O cartão fica no centro, então
 * o `padding` do flyTo desloca o alvo um pouco para cima dele.
 *
 * No desktop o alvo fica a 36% da altura: perto do centro, para a cidade não
 * ficar espremida no topo com um primeiro plano enorme embaixo. Mais para cima
 * (a 22%) a cidade sumia na borda; no centro exato, o cartão a cobria.
 *
 * Quando o cartão ocupa mais da metade da tela — no celular, ou o do gráfico —
 * o alvo fica na faixa livre acima dele, perto de ALVO_ESTREITA, sem entrar
 * no cartão. No celular a câmera também recua um pouco (`zoomOffset`) para a
 * cena caber.
 */
function enquadramento(chapter: Chapter | undefined) {
  const zero = { top: 0, right: 0, bottom: 0, left: 0 };
  // Capítulos que mantêm a câmera da capa: sem padding nem recuo, o mapa não se mexe.
  if (!chapter || chapter.comoCapa) return { padding: zero, zoomOffset: 0 };

  const h = window.innerHeight;
  const w = window.innerWidth;
  const estreita = window.matchMedia(TELA_ESTREITA).matches;
  const extraMobile = estreita ? (chapter.zoomOffsetMobile ?? 0) : 0;

  // Cena centrada na tela, sem desviar do cartão: vista inteira no vão entre
  // um cartão e outro.
  if (chapter.centralizado)
    return {
      padding: zero,
      zoomOffset: (estreita ? -0.8 : -0.3) + extraMobile,
    };

  /*
   * Tela dividida: o mapa só aparece na caixa da metade esquerda (o resto é
   * recortado pelo clip-path de .map-layer--split). O padding tira da conta a
   * metade direita e a margem da caixa, e a cena fica no centro dela. A margem
   * repete o clamp(1rem, 2.2vw, 2rem) de --split-pad no CSS.
   */
  if (chapter.split && !estreita) {
    const margem = Math.min(Math.max(w * 0.022, 16), 32);
    return {
      padding: {
        top: margem,
        bottom: margem,
        left: margem,
        right: w / 2 + margem / 2,
      },
      zoomOffset: -0.3,
    };
  }

  const card = document.querySelector<HTMLElement>(
    `[data-chapter="${chapter.id}"] .card`,
  );
  const rect = card?.getBoundingClientRect();
  const alturaDoCartao = rect?.height ?? card?.offsetHeight ?? h * 0.35;
  // Posição real do cartão na hora do voo — mais fiel do que assumir o centro.
  const topoDoCartao = Math.max(rect?.top ?? (h - alturaDoCartao) / 2, 0);

  let alvo = h * ALVO_DESKTOP;
  if (estreita || alturaDoCartao > h * 0.5) {
    // Cabe na faixa livre (92% do vão) e tenta os ~34% da tela.
    alvo = Math.min(h * ALVO_ESTREITA, topoDoCartao * 0.92);
    alvo = Math.max(alvo, h * 0.08);
  }

  return {
    // O padding de baixo empurra o centro da área útil para a altura do alvo.
    padding: { ...zero, bottom: h - 2 * alvo },
    zoomOffset: (estreita ? -0.8 : -0.3) + extraMobile,
  };
}

/** Até esta distância (m) a câmera desliza entre capítulos; acima, voa. */
const CAMINHADA_MAX = 6000;

/** Ease-in-out cúbico: começa e termina devagar. */
const suave = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

const prefereMenosMovimento = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type UrbanismoSocialStoryProps = {
  /** Chamado quando o mapa fica pronto (terreno aplicado). */
  onMapReady?: () => void;
};

export default function UrbanismoSocialStory({
  onMapReady,
}: UrbanismoSocialStoryProps) {
  const copy = useStoryCopy<UrbanismoSocialCopy>();
  useSmoothScroll();
  const mapRef = useRef<MapRef>(null);
  const activeId = useActiveChapter("cover");
  const activeChapter = CHAPTERS.find((c) => c.id === activeId);
  const chapterCopy = activeChapter
    ? (copy.chapters[activeChapter.id as keyof typeof copy.chapters] as
        | { espacoReservado?: string }
        | undefined)
    : undefined;

  /*
   * Só voa depois que o terreno está aplicado. Ao recarregar a página no meio
   * da história, o navegador restaura o scroll e o capítulo já chega ativo,
   * antes de o mapa ter relevo para sobrevoar.
   */
  const [mapReady, setMapReady] = useState(false);
  const handleReady = useCallback(() => {
    setMapReady(true);
    onMapReady?.();
  }, [onMapReady]);

  /* O scroll escolhe o capítulo; o capítulo comanda a câmera. */
  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map || !mapReady) return;

    // Só a capa não é capítulo; qualquer outro id marcado no DOM está em CHAPTERS.
    const camera = activeChapter ?? COVER_CAMERA;
    const { padding, zoomOffset } = enquadramento(activeChapter);

    /*
     * Reancora a câmera no relevo depois do voo. O MapLibre calcula a altitude
     * do centro enquanto voa; se os tiles de elevação do destino ainda não
     * chegaram, ela fica em 0 m — com o chão a ~2.400 m (já com o exagero), a
     * câmera termina dentro da montanha e o mapa fica preto. Acontece sempre
     * que a página é recarregada no meio da história. Um jumpTo parado, com os
     * tiles já carregados ('idle'), recalcula a altitude e corrige.
     */
    const reancorar = () => map.jumpTo({ center: map.getCenter() });
    const aoParar = () => map.once("idle", reancorar);
    // Antes do flyTo: com duração 0 (menos movimento), o moveend é síncrono.
    map.once("moveend", aoParar);

    const estreita = window.matchMedia(TELA_ESTREITA).matches;
    const destino = {
      center: [
        camera.longitude +
          (estreita ? (activeChapter?.longitudeOffsetMobile ?? 0) : 0),
        camera.latitude,
      ] as [number, number],
      zoom: camera.zoom + zoomOffset,
      pitch:
        camera.pitch +
        (estreita ? (activeChapter?.pitchOffsetMobile ?? 0) : 0),
      bearing: camera.bearing,
      // Sempre explícito: o padding fica gravado no mapa, e a volta para a capa
      // precisa zerá-lo.
      padding,
      // Longo de propósito: o movimento tem que durar o tanto que o leitor leva
      // para atravessar a tela de rolagem do capítulo. Quem pediu menos
      // movimento recebe o corte seco.
      duration: prefereMenosMovimento() ? 0 : 2600,
      essential: true,
    };

    /*
     * Perto, a câmera caminha; longe, ela voa. O flyTo sempre sobe no meio do
     * trajeto e desce no fim — entre capítulos vizinhos isso vira um "zoom out,
     * zoom in" sem sentido. Até CAMINHADA_MAX a câmera desliza em linha reta
     * (easeTo), mantendo a altura: a sensação é de andar pela cidade.
     */
    const distancia = map.getCenter().distanceTo(new LngLat(...destino.center));
    if (distancia <= CAMINHADA_MAX) {
      map.easeTo(destino);
    } else {
      // Voos longos (ex.: continente ↔ cidade) com aceleração e frenagem
      // suaves (ease-in-out cúbico): o padrão do MapLibre arranca rápido e o
      // salto de escala parecia um tranco.
      map.flyTo({ ...destino, curve: 1.2, easing: suave });
    }

    return () => {
      map.off("moveend", aoParar);
      map.off("idle", reancorar);
    };
  }, [activeChapter, mapReady]);

  return (
    <div className="urbanismo-social">
      <MapCanvas
        ref={mapRef}
        overlays={activeChapter?.overlays ?? NENHUM}
        places={activeChapter?.places ?? NENHUM}
        shortLabels={activeChapter?.shortLabels ?? false}
        calloutsMobile={activeChapter?.calloutsMobile}
        mono={!activeChapter || Boolean(activeChapter.mono)}
        split={Boolean(activeChapter?.split)}
        onReady={handleReady}
      />

      {/*
        Painel fixo da metade direita na tela dividida: ocupa a altura toda,
        espelhando a caixa do mapa, e os cartões rolam por cima dele. Mostra
        a figura do capítulo, quando ele tem uma; senão, o espaço reservado.
      */}
      <div
        className={`split-imagem${activeChapter?.split ? " split-imagem--on" : ""}`}
        aria-hidden="true"
      >
        {activeChapter?.figura === "metrocable" ? (
          <FiguraMetrocable />
        ) : activeChapter?.figura === "ponte" ? (
          <FiguraPonte capitulo={activeChapter.id} />
        ) : activeChapter?.figura === "biblioteca" ? (
          <FiguraBiblioteca capitulo={activeChapter.id} />
        ) : activeChapter?.figura === "escadas" ? (
          <FiguraEscadas capitulo={activeChapter.id} />
        ) : activeChapter?.figura === "parques" ? (
          <FiguraParques capitulo={activeChapter.id} />
        ) : (
          <span>
            {chapterCopy?.espacoReservado ??
              activeChapter?.espacoReservado ??
              copy.ui.imagePlaceholder}
          </span>
        )}
      </div>

      <main className="story">
        <Cover />
        <Introducao />
        <Scrolly activeId={activeId} />
        <UrbanismoSocial />
        <OutrosExemplos />
        <Conclusao />
        <Fontes />
        <Credits />
      </main>
    </div>
  );
}
