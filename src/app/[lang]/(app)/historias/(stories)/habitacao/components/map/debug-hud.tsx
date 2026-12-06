"use client";

import { useEffect, useState } from "react";

import type { OdStageStats } from "./od-stage";

type StatsSource = () => OdStageStats | null;

const sources = new Map<string, StatsSource>();

declare global {
  interface Window {
    __habitacaoDebug?: { stats: () => Record<string, OdStageStats | null> };
  }
}

/** Opt-in with `?debug=1`. Read after mount so server and client markup match. */
export function useDebugFlag() {
  const [debug, setDebug] = useState(false);
  useEffect(() => {
    setDebug(new URLSearchParams(window.location.search).get("debug") === "1");
  }, []);
  return debug;
}

/**
 * Live numbers for tuning the choreography: camera, active view, train
 * progress, frame rate, and how much work Mapbox is doing. "tiles/s" should
 * stay near zero while scrolling; anything else means a paint expression is
 * being swapped and Mapbox is reloading the source.
 */
export function DebugHud({
  name,
  stats,
}: {
  name: string;
  stats: StatsSource;
}) {
  const [text, setText] = useState("");

  useEffect(() => {
    sources.set(name, stats);
    window.__habitacaoDebug = {
      stats: () =>
        Object.fromEntries([...sources].map(([key, read]) => [key, read()])),
    };

    let frames = 0;
    let raf = 0;
    const count = () => {
      frames++;
      raf = requestAnimationFrame(count);
    };
    raf = requestAnimationFrame(count);

    let previous = stats();
    let lastTime = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const seconds = (now - lastTime) / 1000;
      const current = stats();
      if (current) {
        const rate = (key: "tileLoads" | "stateWrites") =>
          Math.round((current[key] - (previous?.[key] ?? 0)) / seconds);
        setText(
          [
            `${name} · ${current.view}${current.extras ? "" : " (sem extras)"}`,
            `z ${current.zoom.toFixed(2)}  pitch ${current.pitch.toFixed(0)}  bearing ${current.bearing.toFixed(0)}`,
            `trem ${current.trainProgress.toFixed(3)}${current.tilesLoaded ? "" : "  carregando tiles"}`,
            `fps ${Math.round(frames / seconds)}  tiles/s ${rate("tileLoads")}  estados/s ${rate("stateWrites")}`,
          ].join("\n"),
        );
      }
      previous = current;
      lastTime = now;
      frames = 0;
    }, 500);

    return () => {
      sources.delete(name);
      cancelAnimationFrame(raf);
      window.clearInterval(interval);
    };
  }, [name, stats]);

  return (
    <pre className="absolute right-4 bottom-4 z-20 rounded bg-black/75 px-3 py-2 font-mono text-[11px] leading-snug text-lime-300">
      {text || `${name} · aguardando mapa`}
    </pre>
  );
}
