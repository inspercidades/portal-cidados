"use client";

import type * as React from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Os painéis do mapa são sempre claros, inclusive com o site no tema escuro.
 * Conteúdo em portal (tooltip, dropdown, modal) sai da árvore do geoportal e
 * precisa repetir a classe.
 */
export const MAP_SURFACE = "force-light-theme";

interface MapIconButtonProps extends React.ComponentProps<"button"> {
  active?: boolean;
}

/** Botão quadrado de 36px dos controles sobre o mapa. */
export function MapIconButton({
  active = false,
  className,
  type = "button",
  ...props
}: MapIconButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border shadow-md outline-none transition-[background-color,box-shadow] focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 [&_svg]:size-4",
        active
          ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90"
          : "border-border bg-background text-foreground hover:bg-accent hover:shadow-lg data-[state=open]:bg-accent",
        className,
      )}
      {...props}
    />
  );
}

interface ControlTooltipProps {
  label: string;
  side?: "left" | "right" | "top" | "bottom";
  /**
   * `control`: caixa clara de 36px, sem seta, acima do botão da barra.
   * O componente global de tooltip não muda; só estas classes locais.
   */
  variant?: "default" | "control";
  /** Fechado de propósito, sem desmontar o botão (o foco do Esc depende disso). */
  closed?: boolean;
  children: React.ReactNode;
}

/** Tooltip dos controles do mapa; o filho precisa aceitar ref (botão). */
export function ControlTooltip({
  label,
  side = "left",
  variant = "default",
  closed = false,
  children,
}: ControlTooltipProps) {
  const control = variant === "control";
  return (
    <Tooltip open={closed ? false : undefined}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side={side}
        sideOffset={control ? 16 : 6}
        // O Radix soma a altura da seta à distância. `hidden` não zera isso
        // (`display: block` inline), então a seta some e não ocupa espaço.
        arrowClassName={control ? "invisible size-0" : undefined}
        className={cn(
          MAP_SURFACE,
          control &&
            "flex h-9 items-center whitespace-nowrap rounded-[6px] border border-border bg-background px-3 py-0 text-sm font-normal text-foreground shadow-md",
        )}
      >
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
