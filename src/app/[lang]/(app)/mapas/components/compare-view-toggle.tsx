"use client";

import { ToggleGroup } from "radix-ui";
import { chrome } from "@/i18n/messages/chrome";
import { useLocale } from "@/i18n/use-locale";
import type { CompareView } from "../lib/geoportal-state";

/**
 * Deslizar ou lado a lado, na faixa da barra. A opção escolhida fica com o
 * fundo claro; não há pílula deslizante.
 */
export function CompareViewToggle({
  value,
  onChange,
}: {
  value: CompareView;
  onChange: (value: CompareView) => void;
}) {
  const copy = chrome[useLocale()].maps;
  const options: { value: CompareView; label: string }[] = [
    { value: "swipe", label: copy.compareSwipe },
    { value: "split", label: copy.compareSplit },
  ];

  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(next) => next && onChange(next as CompareView)}
      aria-label={copy.compareView}
      className="grid grid-cols-2 gap-1"
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className="flex cursor-pointer items-center justify-center rounded-[8px] px-4 py-2.5 text-sm text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring data-[state=on]:bg-accent"
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
