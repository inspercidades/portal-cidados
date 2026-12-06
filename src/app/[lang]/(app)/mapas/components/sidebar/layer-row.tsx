"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { SliderLight } from "@/components/ui/slider-light";
import { SwitchLight } from "@/components/ui/switch-light";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { chrome } from "@/i18n/messages/chrome";
import { useLocale, useLocaleHref } from "@/i18n/use-locale";
import { cn } from "@/lib/utils";
import type { GeoportalLayer } from "../../lib/types";
import { MAP_SURFACE } from "../map-control";

/** Separa a última palavra para o ícone de informação não quebrar sozinho. */
function splitLastWord(text: string): [string, string] {
  const cut = text.lastIndexOf(" ");
  return cut < 0 ? ["", text] : [text.slice(0, cut + 1), text.slice(cut + 1)];
}

const actionLink =
  "inline-flex h-7 items-center rounded-[8px] border border-border bg-background px-2.5 text-xs text-foreground outline-none transition-colors hover:border-foreground/40 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring";

interface LayerRowProps {
  layer: GeoportalLayer;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (checked: boolean) => void;
  opacity: number;
  onOpacityChange: (value: number) => void;
  /** Etiqueta ao lado do nome (lado do mapa, na comparação). */
  badge?: string;
}

export function LayerRow({
  layer,
  checked,
  disabled = false,
  onCheckedChange,
  opacity,
  onOpacityChange,
  badge,
}: LayerRowProps) {
  const copy = chrome[useLocale()].maps;
  const hrefFor = useLocaleHref();
  const id = useId();
  const switchId = `${id}-switch`;
  const summaryId = `${id}-summary`;
  const summary = layer.summary ?? layer.description;
  const [head, last] = splitLastWord(layer.name);
  const info = summary ? (
    <Tooltip>
      <TooltipTrigger asChild>
        <Info
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground",
            badge ? "" : "ml-1 inline align-[-2px]",
          )}
          aria-hidden
        />
      </TooltipTrigger>
      <TooltipContent
        side="right"
        sideOffset={6}
        className={cn(MAP_SURFACE, "max-w-60")}
      >
        {summary}
      </TooltipContent>
    </Tooltip>
  ) : null;

  return (
    <div
      className={cn(
        "flex flex-col px-4 py-3 transition-colors",
        checked ? "bg-gray-100" : !disabled && "hover:bg-accent/60",
      )}
    >
      <div
        className={cn(
          "flex justify-between gap-2",
          badge ? "items-center" : "items-start",
        )}
      >
        <label
          htmlFor={switchId}
          className={cn(
            "min-w-0 flex-1 cursor-pointer text-sm leading-relaxed",
            badge && "flex items-center gap-2",
            checked ? "font-medium" : "font-normal",
            disabled && "cursor-not-allowed text-muted-foreground",
          )}
        >
          {badge ? (
            <span className="min-w-0 truncate">{layer.name}</span>
          ) : (
            <>
              <span className="break-words">{head}</span>
              <span className="whitespace-nowrap">
                {last}
                {info}
              </span>
            </>
          )}
          {badge ? info : null}
          {badge ? (
            <span className="shrink-0 rounded-[4px] border border-border bg-background px-1.5 py-px text-[11px] font-medium leading-4 text-gray-700">
              {badge}
            </span>
          ) : null}
        </label>
        {summary ? (
          <span id={summaryId} className="sr-only">
            {summary}
          </span>
        ) : null}
        <SwitchLight
          id={switchId}
          className={cn("ml-2 shrink-0 cursor-pointer", badge ? "" : "mt-0.5")}
          checked={checked}
          disabled={disabled}
          onCheckedChange={onCheckedChange}
          aria-describedby={summary ? summaryId : undefined}
        />
      </div>

      {checked ? (
        <>
          <div className="mt-2 rounded-[8px] border border-border bg-background px-3 pt-3 pb-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">{copy.opacity}</span>
              <span className="tabular-nums text-muted-foreground">
                {opacity}%
              </span>
            </div>
            <SliderLight
              className="mt-2.5 mb-1"
              value={[opacity]}
              onValueChange={([value]) => onOpacityChange(value)}
              max={100}
              step={1}
              aria-label={`${copy.opacity}: ${layer.name}`}
            />
          </div>
          {layer.catalogItemId || layer.storyHref ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {layer.catalogItemId ? (
                <Link
                  href={hrefFor(
                    `/catalogo-de-dados?item=${layer.catalogItemId}`,
                  )}
                  className={actionLink}
                >
                  {copy.openCatalog}
                </Link>
              ) : null}
              {layer.storyHref ? (
                <Link href={hrefFor(layer.storyHref)} className={actionLink}>
                  {copy.openStory}
                </Link>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
