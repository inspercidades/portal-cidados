"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { RadioGroup } from "radix-ui";
import { useEffect, useState } from "react";
import { chrome } from "@/i18n/messages/chrome";
import { useLocale } from "@/i18n/use-locale";
import { cn } from "@/lib/utils";
import { BASE_MAP_IDS, type BaseMapId } from "../lib/base-maps";

/**
 * Lista de mapas base com prévia. O hover e o foco só trocam a imagem;
 * o mapa muda no clique, e aí o card fecha.
 */
export function BasemapPanel({
  value,
  active,
  onChange,
  onClose,
}: {
  value: BaseMapId;
  active: boolean;
  onChange: (id: BaseMapId) => void;
  onClose: () => void;
}) {
  const copy = chrome[useLocale()].maps;
  const reduce = useReducedMotion();
  const [preview, setPreview] = useState<BaseMapId>(value);

  useEffect(() => {
    if (active) setPreview(value);
  }, [active, value]);

  return (
    <div className="flex w-full gap-3 p-3 pb-1 md:w-[36rem]">
      <RadioGroup.Root
        value={value}
        onValueChange={(next) => {
          if ((BASE_MAP_IDS as readonly string[]).includes(next)) {
            onChange(next as BaseMapId);
          }
        }}
        aria-label={copy.baseMap}
        onMouseLeave={() => setPreview(value)}
        className="flex w-24 shrink-0 flex-col md:w-44"
      >
        {BASE_MAP_IDS.map((id) => (
          <RadioGroup.Item
            key={id}
            value={id}
            onMouseEnter={() => setPreview(id)}
            onFocus={() => setPreview(id)}
            onClick={onClose}
            className={cn(
              "cursor-pointer rounded-[10px] px-3 py-3 text-left text-sm font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring md:px-4",
              preview === id ? "bg-accent" : "hover:bg-muted",
            )}
          >
            {copy[id]}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      <div className="relative min-h-28 flex-1 overflow-hidden rounded-[10px] bg-muted md:w-80 md:flex-none">
        <AnimatePresence initial={false}>
          <motion.div
            key={preview}
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2 }}
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(/basemaps/${preview}.jpg)` }}
          />
        </AnimatePresence>
      </div>
    </div>
  );
}
