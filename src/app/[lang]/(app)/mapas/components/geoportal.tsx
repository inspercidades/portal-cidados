"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import {
  ArrowLeft,
  Box,
  Columns2,
  Compass,
  Download,
  Layers,
  LayoutList,
  Maximize2,
  Menu,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  Search,
  Share2,
  X,
} from "lucide-react";
import mapboxgl from "mapbox-gl";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { useShare } from "@/hooks/useShare";
import { htmlLang } from "@/i18n/config";
import { chrome } from "@/i18n/messages/chrome";
import { useLocale, useLocaleHref } from "@/i18n/use-locale";
import { cn } from "@/lib/utils";
import {
  canvasToBlob,
  captureMapBitmap,
  readMapAttribution,
  renderExport,
} from "../engine/export-map";
import type { DataLayer } from "../engine/map-controller";
import { useGeoportalMaps } from "../hooks/use-geoportal-maps";
import { useMediaQuery } from "../hooks/use-media-query";
import {
  BASE_MAP_IDS,
  BASE_MAP_STYLES,
  type BaseMapId,
  DEFAULT_BASE_MAP,
  isBaseMapId,
} from "../lib/base-maps";
import { cityView, findCity } from "../lib/cities";
import { resolveLayerMapView } from "../lib/city-layers";
import { scaleBottom } from "../lib/dock-layout";
import { exportFilename, exportFooter } from "../lib/export-layout";
import type { AddressResult } from "../lib/geocoding";
import {
  DEFAULT_OPACITY,
  type GeoportalState,
  geoportalReducer,
  opacityOf,
  sameGeoportalState,
  visibleLayers,
} from "../lib/geoportal-state";
import type { GeoportalLayer, GeoportalLayersConfig } from "../lib/types";
import {
  type MapCamera,
  parseGeoportalUrl,
  serializeGeoportalUrl,
} from "../lib/url-state";
import { BasemapPanel } from "./basemap-panel";
import { useCityLayers } from "./city-layers-context";
import { CityMenu, CityPickerDialog } from "./city-picker";
import { CompareViewToggle } from "./compare-view-toggle";
import { type ExportFields, ExportPanel } from "./export-panel";
import { MAP_SURFACE } from "./map-control";
import {
  DockButton,
  DockCard,
  type DockMeasure,
  DockSeparator,
  MapDock,
} from "./map-dock";
import {
  type LegendEntry,
  LegendPanel,
  legendExportGroups,
} from "./map-legend";
import { MapScale } from "./map-scale";
import { AddressSearch } from "./sidebar/address-search";
import { ComparePanel, LayerPanel } from "./sidebar/layer-panels";

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";
mapboxgl.accessToken = TOKEN;

const URL_DEFAULTS = { baseMap: DEFAULT_BASE_MAP, opacity: DEFAULT_OPACITY };
const URL_WRITE_DELAY = 300;
const FLY_DURATION = 2000;
const PITCH_3D = 55;
/**
 * As divs dos mapas são do Mapbox: estilo fixo, nunca mexido pelo React.
 * Elas recebem os eventos; os painéis em volta, não (ver `paneA`/`paneB`).
 */
const MAP_FILL: CSSProperties = {
  position: "absolute",
  inset: 0,
  pointerEvents: "auto",
};

/** Cards de legenda das camadas `ids`, na ordem dada. */
function legendEntries(
  layersById: ReadonlyMap<string, GeoportalLayer>,
  ids: readonly (string | null)[],
  baseMap: string,
  caption?: string,
): LegendEntry[] {
  return ids.flatMap((id) => {
    const layer = id ? layersById.get(id) : undefined;
    return layer?.layerType ? [{ layer, caption, baseMap }] : [];
  });
}

function readInitialUrl(
  config: GeoportalLayersConfig,
  params: URLSearchParams,
) {
  const cityLayers = Object.fromEntries(
    Object.entries(config).map(([city, layers]) => [
      city,
      layers.map((layer) => layer.id),
    ]),
  );
  const { state, camera } = parseGeoportalUrl(params, {
    cityLayers,
    baseMaps: BASE_MAP_IDS,
    defaultBaseMap: DEFAULT_BASE_MAP,
  });
  const view = cityView(state.city);
  const initialCamera: MapCamera = {
    center: camera?.center ?? view.center,
    zoom: camera?.zoom ?? view.zoom,
    bearing: camera?.bearing ?? 0,
    pitch: camera?.pitch ?? 0,
  };
  return { state, initialCamera };
}

export default function Geoportal() {
  const lang = useLocale();
  const copy = chrome[lang].maps;
  const hrefFor = useLocaleHref();
  const router = useRouter();
  const searchParams = useSearchParams();
  const config = useCityLayers();
  const isMobile = useMediaQuery("(max-width: 767px)");

  // A query do router já é a do destino neste render. `window.location` só
  // muda no useInsertionEffect, depois — e aí a página anterior apagaria o link.
  const [initial] = useState(() =>
    readInitialUrl(config, new URLSearchParams(searchParams.toString())),
  );
  const [state, dispatch] = useReducer(geoportalReducer, initial.state);
  const [presenting, setPresenting] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [panel, setPanel] = useState<string | null>(null);
  const [legendOpen, setLegendOpen] = useState(true);
  const [dockBox, setDockBox] = useState({ width: 0, height: 0, edge: 16 });
  const [mapWidth, setMapWidth] = useState(0);
  const [mapFailed, setMapFailed] = useState(!TOKEN);
  const mapSectionRef = useRef<HTMLElement>(null);
  const panelRef = useRef<string | null>(null);
  panelRef.current = panel;
  const reduceMotion = useReducedMotion();

  const city = findCity(state.city);
  const cityLayers = config[state.city ?? ""] ?? [];
  const layersById = useMemo(
    () => new Map(cityLayers.map((layer) => [layer.id, layer])),
    [cityLayers],
  );

  const { primaryLayers, secondaryLayers } = useMemo(() => {
    const toDataLayers = (ids: string[]): DataLayer[] =>
      ids.flatMap((id) => {
        const layer = layersById.get(id);
        if (!layer?.tilesetId || !layer.sourceLayer) return [];
        return [
          {
            id,
            name: layer.name,
            tilesetId: layer.tilesetId,
            sourceLayer: layer.sourceLayer,
            layerType: layer.layerType ?? "fill",
            opacity: opacityOf(state, id),
          },
        ];
      });
    const visible = visibleLayers(state);
    return {
      primaryLayers: toDataLayers(visible.primary),
      secondaryLayers: toDataLayers(visible.secondary),
    };
  }, [state, layersById]);

  // --- URL ------------------------------------------------------------------

  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  });
  const cameraRef = useRef<() => MapCamera | null>(() => null);
  const urlTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const routerQueryRef = useRef(searchParams);
  routerQueryRef.current = searchParams;
  // Câmera de um deep link aplicado com o mapa já criado (voltar/avançar).
  const pendingCameraRef = useRef<MapCamera | null>(null);

  const searchKey = searchParams.toString();
  useLayoutEffect(() => {
    const parsed = readInitialUrl(config, new URLSearchParams(searchKey));
    if (sameGeoportalState(parsed.state, stateRef.current)) return;
    pendingCameraRef.current = parsed.initialCamera;
    dispatch({ type: "hydrate", state: parsed.state });
  }, [config, searchKey]);

  const buildSearch = useCallback((current: GeoportalState) => {
    // Sem cidade, o mapa mostra o Brasil atrás do seletor: nada a guardar.
    const camera = current.city ? cameraRef.current() : null;
    return serializeGeoportalUrl(current, camera, URL_DEFAULTS).toString();
  }, []);

  const scheduleUrlWrite = useCallback(
    (current: GeoportalState) => {
      clearTimeout(urlTimer.current);
      // Com debounce: o navegador limita replaceState e o slider de opacidade dispara muito.
      urlTimer.current = setTimeout(() => {
        // Um render antigo, ainda sem cidade, não pode apagar o deep link.
        if (routerQueryRef.current.get("city") && !current.city) return;
        const search = buildSearch(current);
        const url = `${window.location.pathname}${search ? `?${search}` : ""}`;
        if (url !== `${window.location.pathname}${window.location.search}`) {
          // Integrado ao App Router: atualiza `useSearchParams` sem buscar a página de novo.
          window.history.replaceState(null, "", url);
        }
      }, URL_WRITE_DELAY);
    },
    [buildSearch],
  );

  useEffect(() => scheduleUrlWrite(state), [state, scheduleUrlWrite]);
  useEffect(() => () => clearTimeout(urlTimer.current), []);

  // --- Mapas ----------------------------------------------------------------

  const style =
    BASE_MAP_STYLES[
      isBaseMapId(state.baseMap) ? state.baseMap : DEFAULT_BASE_MAP
    ];
  const stacked = isMobile;
  const { stageRef, primaryRef, secondaryRef, primary, secondary } =
    useGeoportalMaps({
      initialCamera: initial.initialCamera,
      style,
      terrain: state.terrain,
      primaryLayers,
      secondaryLayers,
      compare: state.compare.enabled,
      compareView: state.compare.view,
      orientation: stacked ? "horizontal" : "vertical",
      onMoveEnd: () => scheduleUrlWrite(stateRef.current),
      onLayerError: (id) => {
        toast.error(copy.layerError, { description: layersById.get(id)?.name });
        dispatch({ type: "toggleLayer", id, on: false });
        dispatch({ type: "toggleCompareLayer", id, on: false });
      },
      onMapError: () => setMapFailed(true),
    });

  useLayoutEffect(() => {
    cameraRef.current = () => primary?.getCamera() ?? initial.initialCamera;
  });

  const map = primary?.map ?? null;

  useLayoutEffect(() => {
    const next = pendingCameraRef.current;
    if (!next || !map) return;
    pendingCameraRef.current = null;
    // Sem animação: o deep link já nasce no enquadramento da cidade (ou da URL).
    map.jumpTo(next);
  }, [map]);

  const flyToCity = useCallback(
    (name: string | null) => {
      map?.flyTo({
        ...cityView(name),
        bearing: 0,
        pitch: 0,
        duration: FLY_DURATION,
        essential: true,
      });
    },
    [map],
  );

  const flyToLayer = (id: string) => {
    const mapView = layersById.get(id)?.mapView;
    if (!map || !mapView) return;
    map.flyTo({
      ...resolveLayerMapView(mapView, isMobile),
      duration: FLY_DURATION,
      essential: true,
    });
  };

  // --- Busca de endereço ----------------------------------------------------

  const markers = useRef<mapboxgl.Marker[]>([]);
  const clearMarkers = useCallback(() => {
    for (const marker of markers.current) marker.remove();
    markers.current = [];
  }, []);

  const showAddress = (result: AddressResult) => {
    clearMarkers();
    for (const controller of [primary, secondary]) {
      if (!controller) continue;
      markers.current.push(
        new mapboxgl.Marker({ color: "#171717" })
          .setLngLat(result.center)
          .addTo(controller.map),
      );
    }
    if (result.bbox) {
      map?.fitBounds(result.bbox, { padding: 64, maxZoom: 16, duration: 1200 });
    } else {
      map?.flyTo({
        center: result.center,
        zoom: 16,
        duration: 1200,
        essential: true,
      });
    }
    setDrawerOpen(false);
    setPanel(null);
  };

  // Sair da comparação leva o segundo mapa e, com ele, o marcador de lá.
  useEffect(() => {
    if (!secondary) clearMarkers();
  }, [secondary, clearMarkers]);

  // --- Ações ----------------------------------------------------------------

  const selectCity = (name: string) => {
    if (name === state.city) return;
    clearMarkers();
    dispatch({ type: "selectCity", city: name });
    flyToCity(name);
  };

  const toggleLayer = (id: string, on: boolean) => {
    dispatch({ type: "toggleLayer", id, on });
    if (on) flyToLayer(id);
    else if (state.layers.length === 1 && state.layers[0] === id)
      flyToCity(state.city);
  };

  const toggleCompareLayer = (id: string, on: boolean) => {
    const { left, right } = state.compare;
    dispatch({ type: "toggleCompareLayer", id, on });
    // Só a primeira escolha enquadra; depois a câmera fica onde a pessoa deixou.
    if (on && left === null && right === null) flyToLayer(id);
  };

  const setOpacity = (id: string, value: number) =>
    dispatch({ type: "setOpacity", id, value });

  const toggle3D = () => {
    const on = !state.terrain;
    dispatch({ type: "setTerrain", on });
    map?.easeTo({
      pitch: on ? Math.max(map.getPitch(), PITCH_3D) : 0,
      duration: 600,
    });
  };

  const resetView = () => {
    dispatch({ type: "setTerrain", on: false });
    flyToCity(state.city);
  };

  const share = useShare({ copied: copy.linkCopied, failed: copy.shareError });
  const shareView = () => {
    const search = buildSearch(stateRef.current);
    const url = `${window.location.origin}${window.location.pathname}${search ? `?${search}` : ""}`;
    void share({ title: document.title, text: copy.shareText, url });
  };

  const goBack = () => {
    const fromSite = document.referrer.startsWith(window.location.origin);
    if (fromSite && window.history.length > 1) router.back();
    else router.push(hrefFor("/"));
  };

  useEffect(() => {
    if (!presenting) return;
    const onKeyDown = (event: KeyboardEvent) => {
      // Um card aberto consome o Esc (a barra fecha e devolve o foco).
      if (event.key === "Escape" && !panelRef.current) setPresenting(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [presenting]);

  useEffect(() => {
    if (!drawerOpen || !isMobile) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [drawerOpen, isMobile]);

  useEffect(() => {
    if (!isMobile || presenting) setDrawerOpen(false);
  }, [isMobile, presenting]);

  // A página inteira cabe na área visível. Sem isso, no celular o `100vh`
  // inclui a barra do navegador: a barra do mapa fica escondida embaixo e,
  // ao abrir o menu, o topo (fechar/voltar) sai da tela sem scroll para voltar.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const previousHtml = html.style.overflow;
    const previousBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = previousHtml;
      body.style.overflow = previousBody;
    };
  }, []);

  useLayoutEffect(() => {
    const node = mapSectionRef.current;
    if (!node) return;
    const update = () => setMapWidth(node.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const onDockMeasure = useCallback((box: DockMeasure) => {
    setDockBox((current) =>
      current.width === box.width &&
      current.height === box.height &&
      current.edge === box.edge
        ? current
        : box,
    );
  }, []);

  const setLegend = useCallback(
    (next: boolean) => {
      setLegendOpen(next);
      setPanel((current) => {
        if (!next && current === "legend") return null;
        if (next && isMobile) return "legend";
        return current;
      });
    },
    [isMobile],
  );

  // --- Legenda --------------------------------------------------------------

  const { compare } = state;
  const normalLegend = useMemo(
    () => legendEntries(layersById, [...state.layers].reverse(), state.baseMap),
    [layersById, state.layers, state.baseMap],
  );
  const leftLegend = useMemo(
    () =>
      legendEntries(
        layersById,
        [compare.left],
        state.baseMap,
        stacked ? copy.top : copy.left,
      ),
    [layersById, compare.left, state.baseMap, stacked, copy],
  );
  const rightLegend = useMemo(
    () =>
      legendEntries(
        layersById,
        [compare.right],
        state.baseMap,
        stacked ? copy.bottom : copy.right,
      ),
    [layersById, compare.right, state.baseMap, stacked, copy],
  );
  const stackedLegend = useMemo(
    () => [...leftLegend, ...rightLegend],
    [leftLegend, rightLegend],
  );
  const legendGroups = useMemo(
    () =>
      !compare.enabled
        ? [{ entries: normalLegend, className: "top-4 left-4" }]
        : stacked
          ? [{ entries: stackedLegend, className: "top-4 left-4" }]
          : [
              { entries: leftLegend, className: "top-4 left-4" },
              {
                entries: rightLegend,
                className: "top-4 right-4 items-end",
              },
            ],
    [
      compare.enabled,
      stacked,
      normalLegend,
      stackedLegend,
      leftLegend,
      rightLegend,
    ],
  );
  // A exportação espera o mapa carregar. A ref dá a legenda do mapa capturado,
  // mesmo que o mapa base mude durante a espera.
  const legendGroupsRef = useRef(legendGroups);
  legendGroupsRef.current = legendGroups;
  const hasLegend = legendGroups.some((group) => group.entries.length > 0);
  useEffect(() => {
    if (hasLegend) return;
    setLegendOpen(false);
    setPanel((current) => (current === "legend" ? null : current));
  }, [hasLegend]);
  const exportDefaults = useMemo(() => {
    const names = legendGroups.flatMap((group) =>
      group.entries.map((entry) => entry.layer.name),
    );
    return {
      title: names.join(" · ") || copy.exportTitleFallback,
      subtitle: state.city ?? "",
      source: copy.exportSourceDefault,
    };
  }, [
    legendGroups,
    state.city,
    copy.exportTitleFallback,
    copy.exportSourceDefault,
  ]);

  const downloadMap = async (format: "png" | "jpeg", fields: ExportFields) => {
    const stage = stageRef.current;
    const primaryMap = primary?.map;
    if (!stage || !primaryMap) throw new Error("map");
    const bitmap = await captureMapBitmap({
      primary: primaryMap,
      secondary: secondary?.map ?? null,
      stage,
      mode: !compare.enabled
        ? "single"
        : compare.view === "split"
          ? "split"
          : "swipe",
      orientation: stacked ? "horizontal" : "vertical",
    });
    const canvas = await renderExport({
      bitmap,
      cssWidth: stage.clientWidth,
      cssHeight: stage.clientHeight,
      themeRoot: mapSectionRef.current ?? document.body,
      title: fields.title,
      subtitle: fields.subtitle,
      footer: exportFooter({
        source: fields.source,
        sourcePrefix: copy.sourcePrefix,
        showSource: fields.showSource,
        date: new Date().toLocaleDateString(htmlLang[lang], {
          dateStyle: "long",
        }),
        showDate: fields.showDate,
        attribution: readMapAttribution([primaryMap, secondary?.map]),
      }),
      showLogo: fields.showLogo,
      legends: fields.showLegend
        ? legendExportGroups(
            legendGroupsRef.current.flatMap((group) => group.entries),
            copy,
            lang,
          )
        : [],
    });
    const blob = await canvasToBlob(canvas, format);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFilename(
      fields.title,
      new Date(),
      format === "png" ? "png" : "jpg",
    );
    link.click();
    URL.revokeObjectURL(url);
  };

  // --- Layout ---------------------------------------------------------------

  const split = compare.enabled && compare.view === "split";
  // No modo deslizante os dois painéis cobrem o mapa inteiro e a barra só
  // recorta o conteúdo do Mapbox. Sem `pointer-events-none`, o painel de cima
  // capturaria o arrasto também no lado em que o mapa dele está recortado.
  const paneA = cn(
    "pointer-events-none absolute",
    split
      ? stacked
        ? "inset-x-0 top-0 h-1/2"
        : "inset-y-0 left-0 w-1/2"
      : "inset-0",
  );
  const paneB = cn(
    "pointer-events-none absolute",
    split
      ? stacked
        ? "inset-x-0 bottom-0 h-1/2 border-t-4 border-background"
        : "inset-y-0 right-0 w-1/2 border-l-4 border-background"
      : "inset-0",
  );
  const sidebarHidden = presenting || (isMobile && !drawerOpen);
  const scaleClearance = scaleBottom({
    mapWidth,
    dockWidth: dockBox.width,
    dockHeight: dockBox.height,
    scaleWidth: 100,
    edge: dockBox.edge,
  });

  return (
    <div
      data-geoportal
      data-lenis-prevent
      className={cn(
        MAP_SURFACE,
        "fixed inset-0 flex h-dvh max-h-dvh w-full overflow-hidden overscroll-none bg-background text-foreground",
      )}
    >
      <aside
        id="geoportal-sidebar"
        aria-label={copy.layers}
        aria-hidden={sidebarHidden || undefined}
        inert={sidebarHidden}
        className={cn(
          "z-30 flex w-90 shrink-0 flex-col border-r border-border bg-background",
          "transition-[transform,margin] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          "max-md:fixed max-md:top-0 max-md:left-0 max-md:h-dvh max-md:max-h-dvh max-md:w-full max-md:overflow-hidden max-md:shadow-xl",
          presenting ? "md:-ml-90 md:-translate-x-full" : "md:ml-0",
          !presenting && drawerOpen
            ? "max-md:translate-x-0"
            : "max-md:-translate-x-full",
        )}
      >
        <div className="relative z-10 flex shrink-0 items-center gap-2 bg-background px-4 pt-5 pb-4 max-md:pt-[max(1rem,env(safe-area-inset-top))] max-md:pl-16">
          <button
            type="button"
            onClick={goBack}
            aria-label={copy.back}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-border outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring max-md:rounded-[4px]"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </button>
          {state.city ? (
            <CityMenu
              className="min-w-0 flex-1"
              city={state.city}
              onChange={selectCity}
            />
          ) : null}
        </div>
        <div
          data-lenis-prevent
          className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain max-md:pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          {/* Sem cidade, o seletor cobre a tela: não há camadas para listar. */}
          {!state.city ? null : compare.enabled ? (
            <ComparePanel
              key={state.city ?? ""}
              layers={cityLayers}
              left={compare.left}
              right={compare.right}
              stacked={stacked}
              onToggle={toggleCompareLayer}
              opacity={state.opacity}
              onOpacityChange={setOpacity}
            />
          ) : (
            <LayerPanel
              key={state.city ?? ""}
              layers={cityLayers}
              active={state.layers}
              onToggle={toggleLayer}
              onReorder={(layers) =>
                dispatch({ type: "setLayerOrder", layers })
              }
              opacity={state.opacity}
              onOpacityChange={setOpacity}
            />
          )}
        </div>
      </aside>

      <section
        ref={mapSectionRef}
        aria-label={copy.mapLabel}
        className="relative h-full min-w-0 flex-1"
      >
        <div ref={stageRef} className="absolute inset-0 overflow-hidden">
          <div className={paneA}>
            <div ref={primaryRef} style={MAP_FILL} />
          </div>
          {compare.enabled ? (
            <div className={paneB}>
              <div ref={secondaryRef} style={MAP_FILL} />
            </div>
          ) : null}
        </div>

        {mapFailed ? (
          <p
            role="alert"
            className="absolute inset-x-4 top-20 z-20 mx-auto max-w-md rounded-[8px] border border-border bg-background p-4 text-sm shadow-md"
          >
            {copy.mapError}
          </p>
        ) : null}

        {!presenting ? (
          <button
            type="button"
            onClick={() => setDrawerOpen((open) => !open)}
            aria-label={drawerOpen ? copy.closeMenu : copy.openMenu}
            aria-expanded={drawerOpen}
            aria-controls="geoportal-sidebar"
            className={cn(
              "fixed top-[max(1rem,env(safe-area-inset-top))] left-4 z-50 flex size-10 items-center justify-center overflow-hidden rounded-[4px] border border-border bg-background outline-none transition-[box-shadow,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring md:hidden",
              drawerOpen ? "shadow-none" : "shadow-md",
            )}
          >
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={drawerOpen ? "close" : "open"}
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, rotate: drawerOpen ? -90 : 90, scale: 0.6 }
                }
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={
                  reduceMotion
                    ? undefined
                    : { opacity: 0, rotate: drawerOpen ? 90 : -90, scale: 0.6 }
                }
                transition={{
                  duration: reduceMotion ? 0 : 0.35,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex"
              >
                {drawerOpen ? (
                  <X className="size-4" aria-hidden />
                ) : (
                  <Menu className="size-4" aria-hidden />
                )}
              </motion.span>
            </AnimatePresence>
          </button>
        ) : null}

        {!isMobile ? (
          <LegendPanel
            groups={legendGroups}
            open={legendOpen}
            onOpenChange={setLegend}
          />
        ) : null}

        <MapDock
          label={copy.controls}
          open={panel}
          onOpenChange={setPanel}
          onMeasure={onDockMeasure}
          strip={
            compare.enabled ? (
              <CompareViewToggle
                value={compare.view}
                onChange={(view) => dispatch({ type: "setCompareView", view })}
              />
            ) : undefined
          }
        >
          <DockButton panel="basemap" label={copy.baseMap}>
            <Layers aria-hidden />
          </DockButton>
          <DockButton
            label={hasLegend ? copy.legend : copy.legendUnavailable}
            unavailable={hasLegend ? undefined : copy.legendUnavailable}
            panel={isMobile ? "legend" : undefined}
            pressed={isMobile ? undefined : legendOpen}
            onClick={
              isMobile ? undefined : () => setLegendOpen((current) => !current)
            }
          >
            <LayoutList aria-hidden />
          </DockButton>
          <DockButton
            label={compare.enabled ? copy.exitCompare : copy.compare}
            pressed={compare.enabled}
            emphasis="primary"
            onClick={() =>
              dispatch({ type: "setCompare", enabled: !compare.enabled })
            }
          >
            <Columns2 aria-hidden />
          </DockButton>
          <DockSeparator />
          <DockButton panel="search" label={copy.searchAddress}>
            <Search aria-hidden />
          </DockButton>
          <DockButton
            label={copy.view3d}
            pressed={state.terrain}
            onClick={toggle3D}
          >
            <Box aria-hidden />
          </DockButton>
          <DockButton
            label={copy.north}
            onClick={() => map?.easeTo({ bearing: 0, duration: 500 })}
          >
            <Navigation aria-hidden />
          </DockButton>
          <DockButton label={copy.reset} onClick={resetView}>
            <Compass aria-hidden />
          </DockButton>
          <DockButton label={copy.zoomIn} onClick={() => map?.zoomIn()}>
            <Plus aria-hidden />
          </DockButton>
          <DockButton label={copy.zoomOut} onClick={() => map?.zoomOut()}>
            <Minus aria-hidden />
          </DockButton>
          <DockSeparator />
          <DockButton label={copy.share} onClick={shareView}>
            <Share2 aria-hidden />
          </DockButton>
          <DockButton panel="export" label={copy.exportImage}>
            <Download aria-hidden />
          </DockButton>
          <DockButton
            label={presenting ? copy.exitPresentation : copy.presentation}
            pressed={presenting}
            onClick={() => setPresenting((current) => !current)}
          >
            {presenting ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
          </DockButton>
          <DockCard id="basemap">
            <BasemapPanel
              value={
                isBaseMapId(state.baseMap) ? state.baseMap : DEFAULT_BASE_MAP
              }
              active={panel === "basemap"}
              onChange={(baseMap: BaseMapId) =>
                dispatch({ type: "setBaseMap", baseMap })
              }
              onClose={() => setPanel(null)}
            />
          </DockCard>
          <DockCard id="search" fill>
            <div className="w-full min-w-[280px] p-3 pb-1">
              <AddressSearch
                key={state.city ?? ""}
                variant="inline"
                city={city}
                onSelect={showAddress}
              />
            </div>
          </DockCard>
          <DockCard id="export">
            <ExportPanel
              open={panel === "export"}
              defaults={exportDefaults}
              onDownload={downloadMap}
              onClose={() => setPanel(null)}
            />
          </DockCard>
          {isMobile ? (
            <DockCard id="legend">
              <div className="max-h-[50vh] w-full overflow-y-auto p-3">
                <LegendPanel
                  bare
                  groups={legendGroups}
                  open={panel === "legend"}
                  onOpenChange={setLegend}
                />
              </div>
            </DockCard>
          ) : null}
        </MapDock>

        <MapScale
          map={map}
          className="absolute right-4 z-[4]"
          style={{ bottom: scaleClearance }}
        />
      </section>

      <CityPickerDialog open={!state.city && !presenting} onPick={selectCity} />
    </div>
  );
}
