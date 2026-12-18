"use client";

import { setWorkerUrl } from "maplibre-gl";
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import MapLibreMap, { type MapRef, Marker } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";

import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";

import {
  MAP_STYLE,
  OVERLAYS,
  type OverlayId,
  TERRAIN_SOURCE,
} from "../config/basemap";
import { COVER_CAMERA } from "../config/chapters";
import { PLACES, type Place, type PlaceId } from "../config/places";

/*
 * O MapLibre 6 acha o próprio worker montando o endereço em tempo de execução.
 * No Next o worker e o shared.mjs ficam em public/; setWorkerUrl aponta para
 * eles antes de o primeiro mapa ser criado.
 */
setWorkerUrl("/historias/urbanismo-social/maplibre/maplibre-gl-worker.mjs");

/** Exagero fixo do relevo: alto o bastante para ler as encostas do vale. */
const EXAGGERATION = 1.5;

/** Callouts e rótulos curtos dos PUIs só abaixo desta largura. */
const TELA_ESTREITA = "(max-width: 720px)";

type Callout = { x: number; y: number };

type Props = {
  /** Linhas acesas no capítulo ativo. */
  overlays: readonly OverlayId[];
  /** Lugares rotulados no capítulo ativo. */
  places: readonly PlaceId[];
  /** Rótulos curtos no capítulo ativo. */
  shortLabels: boolean;
  /** Callouts do capítulo ativo (sobrescrevem o do lugar no celular). */
  calloutsMobile?: Partial<Record<PlaceId, Callout>>;
  /** Mapa em preto e branco (capa e primeiros capítulos). */
  mono: boolean;
  /** Mapa recolhido na caixa da metade esquerda (capítulos com `split`). */
  split: boolean;
  /** Avisa quando o terreno já está aplicado e a câmera pode voar. */
  onReady: () => void;
};

/**
 * O mapa da narrativa. Fica numa camada fixa atrás do texto e é conduzido pelo
 * scroll — nunca pelo leitor.
 *
 * `interactive={false}` não é cosmético: com a interação ligada o mapa captura
 * a roda do mouse para dar zoom, e a página simplesmente para de rolar.
 */
export const MapCanvas = forwardRef<MapRef, Props>(function MapCanvas(
  { overlays, places, shortLabels, calloutsMobile, mono, split, onReady },
  ref,
) {
  const copy = useStoryCopy<UrbanismoSocialCopy>();
  const [ready, setReady] = useState(false);
  const [estreita, setEstreita] = useState(false);
  const shownLabel = useRef<Partial<Record<PlaceId, string>>>({});

  useEffect(() => {
    const mq = window.matchMedia(TELA_ESTREITA);
    const sync = () => setEstreita(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /*
   * O terreno é reaplicado quando o estilo fica pronto. Vale gatilhar no
   * 'styledata' e não no 'load': o 'load' espera todos os tiles iniciais e
   * pode demorar — ou nem disparar, se um provedor falhar.
   */
  useEffect(() => {
    if (!ready) return;
    const map = typeof ref === "function" ? null : ref?.current?.getMap();
    if (!map) return;
    map.setTerrain({ source: TERRAIN_SOURCE, exaggeration: EXAGGERATION });
    onReady();
  }, [ready, ref, onReady]);

  /*
   * Acende as camadas do capítulo e apaga as demais. A transição de opacidade
   * declarada no estilo transforma a troca em fade.
   */
  useEffect(() => {
    if (!ready) return;
    const map = typeof ref === "function" ? null : ref?.current?.getMap();
    if (!map) return;

    for (const [id, opacity] of Object.entries(OVERLAYS)) {
      const layer = map.getLayer(id);
      if (!layer) continue;
      const on = overlays.includes(id as OverlayId);
      const valor = on ? opacity : 0;
      if (layer.type === "circle") {
        map.setPaintProperty(id, "circle-opacity", valor);
        map.setPaintProperty(id, "circle-stroke-opacity", valor);
      } else {
        map.setPaintProperty(
          id,
          layer.type === "fill" ? "fill-opacity" : "line-opacity",
          valor,
        );
      }
    }
  }, [ready, overlays, ref]);

  return (
    <div
      className={`map-layer${mono ? " map-layer--mono" : ""}${split ? " map-layer--split" : ""}`}
      aria-hidden="true"
    >
      <MapLibreMap
        ref={ref}
        mapStyle={MAP_STYLE}
        initialViewState={COVER_CAMERA}
        interactive={false}
        maxPitch={85}
        // Sem barra de atribuição sobre o mapa: os créditos ficam no Outro.
        attributionControl={false}
        onStyleData={() => setReady(true)}
        onLoad={() => setReady(true)}
        style={{ position: "absolute", inset: 0 }}
      >
        {/* Todos os rótulos ficam montados; o capítulo só troca quem aparece,
            e o CSS faz o fade. */}
        {(Object.keys(PLACES) as PlaceId[]).map((id) => {
          // Place unifica o union inferido de PLACES (callout/short opcionais).
          const place: Place = PLACES[id];
          const placeCopy = copy.places[id] as
            | { name: string; short?: string }
            | undefined;
          const name = placeCopy?.name ?? place.name;
          const short = placeCopy?.short ?? place.short;
          const on = places.includes(id);
          // Callout só no celular: override do capítulo > callout do lugar.
          const callout = estreita
            ? (calloutsMobile?.[id] ?? place.callout)
            : undefined;
          // Só atualiza o texto de quem está aceso: quem está apagando mantém o
          // rótulo com que foi visto, sem trocar de texto no meio do fade.
          // Callout no celular usa o curto (PUIs); o resto só com shortLabels.
          const preferShort = shortLabels || Boolean(callout && short);
          if (on) shownLabel.current[id] = preferShort ? (short ?? name) : name;
          const label = shownLabel.current[id] ?? name;
          const leaderLen = callout ? Math.hypot(callout.x, callout.y) : 0;
          const leaderAngle = callout
            ? (Math.atan2(callout.y, callout.x) * 180) / Math.PI
            : 0;
          return (
            <Marker
              key={id}
              longitude={place.longitude}
              latitude={place.latitude}
              anchor={callout ? "center" : "bottom"}
            >
              <div
                className={`place place--${place.kind}${callout ? " place--callout" : ""}${on ? " place--on" : ""}`}
                style={
                  callout
                    ? ({
                        "--callout-x": `${callout.x}px`,
                        "--callout-y": `${callout.y}px`,
                      } as CSSProperties)
                    : undefined
                }
              >
                {callout ? (
                  <span
                    className="place__leader"
                    style={{
                      width: leaderLen,
                      transform: `rotate(${leaderAngle}deg)`,
                    }}
                  />
                ) : null}
                <span className="place__label">{label}</span>
                <span className="place__dot" />
              </div>
            </Marker>
          );
        })}
      </MapLibreMap>
    </div>
  );
});
