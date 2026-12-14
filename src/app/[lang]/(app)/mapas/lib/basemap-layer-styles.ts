import type { Locale } from "@/i18n/config";
import { BASE_MAP_STYLES } from "./base-maps";
import {
  extractLegendFromPaint,
  getLayerStyle,
  type LayerStyle,
  layerStyles,
} from "./layer-styles";
import { lightLayerStyles } from "./layer-styles-light";

/** One resolver for map paint and every legend, including image exports. */
export function getBasemapLayerStyle(
  idOrSourceLayer: string,
  baseMap: string,
): LayerStyle | null {
  const current =
    getLayerStyle(idOrSourceLayer) ??
    Object.values(layerStyles).find((style) => style.id === idOrSourceLayer);
  if (!current) return null;
  // Satellite retains the brighter dark-map colors over photographic detail.
  return baseMap === "light"
    ? (lightLayerStyles[current.id] ?? current)
    : current;
}

export function createBasemapStyledLayer(
  layerId: string,
  sourceLayer: string,
  _tilesetId: string,
  mapStyle: string,
): LayerStyle | null {
  const baseMap = mapStyle === BASE_MAP_STYLES.light ? "light" : "dark";
  const style = getBasemapLayerStyle(sourceLayer, baseMap);
  if (!style) return null;
  return {
    ...style,
    id: layerId,
    source: layerId,
    "source-layer": sourceLayer,
  };
}

export function getBasemapLayerLegend(
  idOrSourceLayer: string,
  baseMap: string,
  lang: Locale = "pt",
) {
  const style = getBasemapLayerStyle(idOrSourceLayer, baseMap);
  return style ? extractLegendFromPaint(style, lang) : null;
}
