"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronDown } from "lucide-react";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import "mapbox-gl/dist/mapbox-gl.css";
import MapboxMap, { type MapRef } from "react-map-gl/mapbox";

import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";

import { DebugHud, useDebugFlag } from "./debug-hud";
import {
  LEGEND_COLORS,
  type LegendKey,
  LINHA6_GRAY,
  MAPBOX_CONFIG,
  MAPBOX_STYLE,
  type MapView,
  NO_DATA_COLOR,
} from "./map-config";
import { attachOdStage, type OdStage } from "./od-stage";

/**
 * The train GLB (16 MB) and the procedural buildings are only needed in the
 * scenarios section. Start building them when the map is this close to the
 * viewport, instead of during the opening of the page.
 */
const EXTRAS_ROOT_MARGIN = "250% 0px";

export type OdMapHandle = {
  setTrainProgress: (progress: number) => void;
  setBuildingsProgress: (progress: number) => void;
};

export type Legend = {
  unit: string;
  note: string;
  items: { label: string; color: string }[];
};

/** Legend for a view: the copy's class labels, the map colours, "no data". */
export function legendFor(
  key: LegendKey | null,
  copy: HabitacaoCopy["map"],
  progressive = false,
): Legend | null {
  if (!key) return null;
  const source = {
    mora: copy.legendMora,
    trab: copy.legendTrab,
    transporte: copy.legendTransporte,
    adensamento: copy.legendAdensamento,
  }[key];
  const colors = LEGEND_COLORS[key];
  return {
    unit: source.unit,
    note: source.note,
    items: [
      ...source.classes.map((label, index) => ({
        label,
        color: colors[index],
      })),
      ...(progressive
        ? [{ label: copy.pendingZones, color: LINHA6_GRAY }]
        : []),
      { label: copy.noData, color: NO_DATA_COLOR },
    ],
  };
}

type OdMapProps = {
  view: MapView;
  withExtras?: boolean;
  title: string;
  source: string;
  legend: Legend | null;
  showLegend: string;
  hideLegend: string;
  illustrationNote?: string;
  onReady?: () => void;
};

function MapCaption({
  title,
  source,
  legend,
  showLegend,
  hideLegend,
  illustrationNote,
}: {
  title: string;
  source: string;
  legend: Legend | null;
  showLegend: string;
  hideLegend: string;
  illustrationNote?: string;
}) {
  const [open, setOpen] = useState(false);
  const preview = Boolean(legend) && !open;

  return (
    <div className={`pointer-events-none absolute top-4 left-4 max-w-[calc(100%-2rem)] rounded-md bg-[#f4f4f5]/90 px-4 pt-3 font-inter ring-1 ring-black/10 backdrop-blur-sm sm:max-w-xs ${preview ? "pb-5 md:pb-3" : "pb-3"}`}>
      <p className="text-sm font-bold text-[#171717]">{title}</p>
      <div className="relative">
        <p
          className={`mt-0.5 text-xs leading-4 text-[#6b7280] ${
            preview ? "max-h-8 overflow-hidden md:max-h-none md:overflow-visible" : ""
          }`}
        >
          {source}
        </p>
        {legend && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? hideLegend : showLegend}
            onClick={() => setOpen((current) => !current)}
            className={`pointer-events-auto flex justify-center text-[#6b7280] md:hidden ${
              open
                ? "mt-1 w-full py-1"
                : "absolute inset-x-0 bottom-0 h-6 items-center bg-gradient-to-t from-[#f4f4f5] from-35% via-[#f4f4f5]/80 to-transparent"
            }`}
          >
            <ChevronDown
              aria-hidden
              className={`size-4 transition-transform duration-300 ${open ? "rotate-180" : "translate-y-3"}`}
            />
          </button>
        )}
      </div>
      {legend ? (
        <div
          className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          } md:grid-rows-[1fr]!`}
        >
          <div className="overflow-hidden">
            <div className="mt-3 border-t border-black/10 pt-3">
              <p className="text-xs font-semibold text-[#171717]">
                {legend.unit}
              </p>
              <ul className="mt-1.5 space-y-0.5">
                {legend.items.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center gap-2 text-xs text-[#6b7280]"
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-[2px]"
                      style={{ background: item.color }}
                    />
                    {item.label}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[10px] leading-snug text-[#6b7280]">
                {legend.note}
              </p>
            </div>
            {illustrationNote && (
              <p className="mt-2 text-[10px] leading-snug text-[#6b7280]">
                {illustrationNote}
              </p>
            )}
          </div>
        </div>
      ) : (
        illustrationNote && (
          <p className="mt-2 text-[10px] leading-snug text-[#6b7280]">
            {illustrationNote}
          </p>
        )
      )}
    </div>
  );
}

export const OdMap = forwardRef<OdMapHandle, OdMapProps>(function OdMap(
  {
    view,
    withExtras = false,
    title,
    source,
    legend,
    showLegend,
    hideLegend,
    illustrationNote,
    onReady,
  },
  ref,
) {
  const mapRef = useRef<MapRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<OdStage | null>(null);
  const extrasWantedRef = useRef(false);
  const progressRef = useRef({ train: 0, buildings: 0 });
  const viewRef = useRef(view);
  const onReadyRef = useRef(onReady);
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const debug = useDebugFlag();
  viewRef.current = view;
  onReadyRef.current = onReady;

  const readStats = useCallback(() => stageRef.current?.stats() ?? null, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!withExtras || !node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        extrasWantedRef.current = true;
        stageRef.current?.loadExtras();
        observer.disconnect();
      },
      { rootMargin: EXTRAS_ROOT_MARGIN },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [withExtras]);

  useImperativeHandle(ref, () => ({
    setTrainProgress(progress) {
      progressRef.current.train = progress;
      stageRef.current?.setTrainProgress(progress);
    },
    setBuildingsProgress(progress) {
      progressRef.current.buildings = progress;
      stageRef.current?.setBuildingsProgress(progress);
    },
  }));

  useEffect(() => {
    if (token) return;
    console.warn("NEXT_PUBLIC_MAPBOX_TOKEN is not set");
    onReadyRef.current?.();
  }, [token]);

  useEffect(() => {
    return () => {
      stageRef.current?.destroy();
      stageRef.current = null;
    };
  }, []);

  useEffect(() => {
    stageRef.current?.setView(view);
  }, [view]);

  const handleLoad = () => {
    const map = mapRef.current?.getMap();
    if (!map || stageRef.current) return;
    stageRef.current = attachOdStage(map, {
      withExtras,
      initialView: viewRef.current,
    });
    stageRef.current.setTrainProgress(progressRef.current.train);
    stageRef.current.setBuildingsProgress(progressRef.current.buildings);
    if (extrasWantedRef.current) stageRef.current.loadExtras();
    map.once("idle", () => {
      onReadyRef.current?.();
      requestAnimationFrame(() => ScrollTrigger.refresh());
    });
  };

  if (!token) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#e7e7e7] font-inter text-sm text-[#3F3F3F]">
        {title}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="pointer-events-none relative h-full w-full"
    >
      {debug && (
        <DebugHud name={withExtras ? "cenarios" : "cidade"} stats={readStats} />
      )}
      <MapboxMap
        ref={mapRef}
        mapboxAccessToken={token}
        mapStyle={MAPBOX_STYLE}
        config={MAPBOX_CONFIG}
        projection="mercator"
        initialViewState={{
          longitude: -46.633,
          latitude: -23.68,
          zoom: 9.6,
          pitch: 50,
          bearing: -15,
        }}
        dragPan={false}
        dragRotate={false}
        scrollZoom={false}
        keyboard={false}
        doubleClickZoom={false}
        touchZoomRotate={false}
        onLoad={handleLoad}
        style={{ width: "100%", height: "100%", pointerEvents: "none" }}
      />
      <MapCaption
        title={title}
        source={source}
        legend={legend}
        showLegend={showLegend}
        hideLegend={hideLegend}
        illustrationNote={illustrationNote}
      />
    </div>
  );
});
