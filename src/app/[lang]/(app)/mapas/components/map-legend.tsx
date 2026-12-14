"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import { type Chrome, chrome } from "@/i18n/messages/chrome";
import { useLocale } from "@/i18n/use-locale";
import { cn } from "@/lib/utils";
import { getBasemapLayerLegend } from "../lib/basemap-layer-styles";
import type { LegendItem } from "../lib/layer-styles";
import type { GeoportalLayer } from "../lib/types";

const FALLBACK_COLOR = "#007cbf";

type MapsCopy = Chrome["maps"];

export interface LegendEntry {
  layer: GeoportalLayer;
  baseMap: string;
  /** Lado do mapa na comparação ("Esquerda", "Superior"…). */
  caption?: string;
}

function legendItems(
  layer: GeoportalLayer,
  baseMap: string,
  lang: Locale,
): LegendItem[] {
  const fromStyle =
    (layer.sourceLayer &&
      getBasemapLayerLegend(layer.sourceLayer, baseMap, lang)) ||
    getBasemapLayerLegend(layer.id, baseMap, lang);
  if (fromStyle && fromStyle.length > 0) return fromStyle;
  return [
    { color: FALLBACK_COLOR, label: "Dados disponíveis", value: "Ativo" },
  ];
}

/** `layer-styles.ts` (gerado) escreve alguns rótulos em português. */
function translateValue(value: string, copy: MapsCopy) {
  const known: Record<string, string> = {
    "Dados disponíveis": copy.available,
    Ativo: copy.active,
    Outros: copy.other,
    "Sem dado": copy.noData,
    "Linha 6-Laranja": copy.line6,
    Valor: copy.value,
  };
  return known[value] ?? value;
}

const SWATCH: Record<string, string> = {
  line: "h-0.5 w-6 rounded-[2px]",
  circle: "size-4 rounded-full",
  fill: "size-4 rounded-[4px]",
  symbol: "size-4 rounded-[4px]",
};

function LegendCard({
  entry,
  copy,
  onClose,
}: {
  entry: LegendEntry;
  copy: MapsCopy;
  onClose: () => void;
}) {
  const lang = useLocale();
  const { layer, caption, baseMap } = entry;
  const swatch = SWATCH[layer.layerType ?? "fill"];

  return (
    <section
      aria-label={`${copy.legend}: ${layer.name}`}
      className="rounded-[8px] border border-border bg-background p-4 shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {caption ? (
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {caption}
            </p>
          ) : null}
          <h3 className="text-sm font-semibold leading-snug tracking-tight">
            {layer.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={`${copy.closeLegend}: ${layer.name}`}
          className="-mt-0.5 -mr-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {layer.description ? (
        <p className="mt-1 mb-3 text-xs leading-snug text-muted-foreground">
          {layer.description}
        </p>
      ) : null}
      <ul className="space-y-1">
        {legendItems(layer, baseMap, lang).map((item) => (
          <li
            key={`${item.label}-${item.value}-${item.color}`}
            className="flex items-center gap-2"
          >
            <span
              aria-hidden
              className={cn("shrink-0", swatch)}
              style={{ backgroundColor: item.color }}
            />
            {item.value !== undefined && item.value !== "" ? (
              <span className="py-0.5 text-xs font-semibold">
                {translateValue(String(item.value), copy)}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

export interface ExportLegendGroup {
  name: string;
  entries: { color: string; text: string }[];
}

/** Grupos de legenda já com o texto traduzido, para desenhar na imagem. */
export function legendExportGroups(
  entries: LegendEntry[],
  copy: MapsCopy,
  lang: Locale,
): ExportLegendGroup[] {
  return entries.map((entry) => ({
    name: entry.caption
      ? `${entry.caption} — ${entry.layer.name}`
      : entry.layer.name,
    entries: legendItems(entry.layer, entry.baseMap, lang).map((item) => ({
      color: item.color,
      text:
        item.value !== undefined && item.value !== ""
          ? translateValue(String(item.value), copy)
          : item.label,
    })),
  }));
}

export interface LegendGroup {
  entries: LegendEntry[];
  className?: string;
}

/**
 * Cards de legenda. O botão da barra mostra e esconde o conjunto; o X fecha
 * só aquele card, e o último X recolhe tudo. Uma camada nova reabre o conjunto.
 * `bare` é o card da barra no celular, sem posição absoluta.
 */
export function LegendPanel({
  groups,
  open,
  onOpenChange,
  bare = false,
}: {
  groups: LegendGroup[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bare?: boolean;
}) {
  const copy = chrome[useLocale()].maps;
  const [hidden, setHidden] = useState<string[]>([]);
  const known = useRef<string[] | null>(null);
  const wasOpen = useRef(open);
  const entries = groups.flatMap((group) => group.entries);

  useEffect(() => {
    if (open && !wasOpen.current) setHidden([]);
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    const ids = entries.map((entry) => entry.layer.id);
    if (known.current === null) {
      known.current = ids;
      return;
    }
    const added = ids.filter((id) => !known.current?.includes(id));
    known.current = ids;
    if (added.length === 0) return;
    setHidden((current) => current.filter((id) => !added.includes(id)));
    onOpenChange(true);
  }, [entries, onOpenChange]);

  if (!open) return null;

  const closeCard = (id: string) => {
    const next = hidden.includes(id) ? hidden : [...hidden, id];
    setHidden(next);
    if (entries.every((entry) => next.includes(entry.layer.id))) {
      onOpenChange(false);
    }
  };

  const stacks = groups
    .map((group) => ({
      ...group,
      visible: group.entries.filter(
        (entry) => !hidden.includes(entry.layer.id),
      ),
    }))
    .filter((group) => group.visible.length > 0);

  if (stacks.length === 0) return null;

  return (
    <>
      {stacks.map((group) => (
        <div
          key={group.visible.map((entry) => entry.layer.id).join("-")}
          data-lenis-prevent
          className={cn(
            "flex flex-col gap-3",
            bare
              ? "w-full"
              : "absolute z-10 max-h-[calc(100%-7rem)] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto",
            group.className,
          )}
        >
          {group.visible.map((entry) => (
            <LegendCard
              key={entry.layer.id}
              entry={entry}
              copy={copy}
              onClose={() => closeCard(entry.layer.id)}
            />
          ))}
        </div>
      ))}
    </>
  );
}
