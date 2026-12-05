"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import "mapbox-gl/dist/mapbox-gl.css";
import MapboxMap, { type MapRef } from "react-map-gl/mapbox";

import { DebugHud, useDebugFlag } from "./debug-hud";
import { DECILE_COLORS, MAPBOX_STYLE, type MapView } from "./map-config";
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

type Legend = { unit: string; decis: readonly string[] };

type OdMapProps = {
  view: MapView;
  withExtras?: boolean;
  title: string;
  source: string;
  legend: Legend | null;
  onReady?: () => void;
};

export const OdMap = forwardRef<OdMapHandle, OdMapProps>(function OdMap(
  { view, withExtras = false, title, source, legend, onReady },
  ref,
) {
  const mapRef = useRef<MapRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<OdStage | null>(null);
  const extrasWantedRef = useRef(false);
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
      stageRef.current?.setTrainProgress(progress);
    },
    setBuildingsProgress(progress) {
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
        style={{ width: "100%", height: "100%" }}
      />
      <div className="absolute top-4 left-4 rounded-md bg-[#f4f4f5]/90 px-4 py-3 font-inter ring-1 ring-black/10 backdrop-blur-sm">
        <p className="text-sm font-bold whitespace-nowrap text-[#171717]">
          {title}
        </p>
        <p className="mt-0.5 text-xs text-[#6b7280]">{source}</p>
        {legend && (
          <div className="mt-3 border-t border-black/10 pt-3">
            <p className="text-xs font-semibold text-[#171717]">
              {legend.unit}
            </p>
            <ul className="mt-1.5 space-y-0.5">
              {legend.decis.map((range, index) => (
                <li
                  key={range}
                  className="flex items-center gap-2 text-xs text-[#6b7280]"
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-[2px]"
                    style={{ background: DECILE_COLORS[index] }}
                  />
                  {range}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
});
