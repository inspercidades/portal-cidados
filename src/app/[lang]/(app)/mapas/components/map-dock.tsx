"use client";

import { motion, useReducedMotion } from "motion/react";
import { Toolbar } from "radix-ui";
import {
  Children,
  createContext,
  isValidElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { DOCK_MOBILE_MAX, dockWidth } from "../lib/dock-layout";
import { ControlTooltip } from "./map-control";

const EASE = [0.22, 1, 0.36, 1] as const;

export interface DockMeasure {
  width: number;
  height: number;
  /** Distância do card até a borda de baixo da área do mapa. */
  edge: number;
}

interface DockApi {
  open: string | null;
  suppressed: boolean;
  toggle: (id: string) => void;
  registerTrigger: (id: string, node: HTMLButtonElement | null) => void;
}

const DockContext = createContext<DockApi | null>(null);

function useDock(): DockApi {
  const dock = useContext(DockContext);
  if (!dock) throw new Error("DockButton precisa estar dentro de MapDock");
  return dock;
}

interface Layout {
  mapWidth: number;
  row: number;
  widths: Record<string, number>;
  heights: Record<string, number>;
  stripHeight: number;
}

function sameLayout(a: Layout, b: Layout): boolean {
  if (
    a.mapWidth !== b.mapWidth ||
    a.row !== b.row ||
    a.stripHeight !== b.stripHeight
  ) {
    return false;
  }
  const keys = new Set([...Object.keys(a.widths), ...Object.keys(b.widths)]);
  for (const key of keys) {
    if (a.widths[key] !== b.widths[key] || a.heights[key] !== b.heights[key]) {
      return false;
    }
  }
  return true;
}

/**
 * Barra única no rodapé do mapa. Os botões são filhos; os cards também.
 * Um card por vez. A largura e a altura medidas animam; a primeira medida
 * não anima, para a barra não encolher ao aparecer.
 */
export function MapDock({
  label,
  open,
  onOpenChange,
  strip,
  onMeasure,
  children,
}: {
  label: string;
  open: string | null;
  onOpenChange: (id: string | null) => void;
  /** Faixa acima dos botões. Some enquanto um card está aberto. */
  strip?: ReactNode;
  onMeasure?: (box: DockMeasure) => void;
  children: ReactNode;
}) {
  const buttons: ReactNode[] = [];
  const cards: ReactNode[] = [];
  for (const child of Children.toArray(children)) {
    if (!isValidElement(child)) continue;
    if (child.type === DockCard) cards.push(child);
    else buttons.push(child);
  }

  const reduce = useReducedMotion();
  const shellRef = useRef<HTMLDivElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  const [layout, setLayout] = useState<Layout | null>(null);
  const [ready, setReady] = useState(false);
  const showStrip = Boolean(strip) && open === null;

  const registerTrigger = useCallback(
    (id: string, node: HTMLButtonElement | null) => {
      if (node) triggers.current.set(id, node);
      else triggers.current.delete(id);
    },
    [],
  );

  const toggle = useCallback(
    (id: string) => onOpenChange(open === id ? null : id),
    [onOpenChange, open],
  );

  // Ligar a comparação (a faixa passa a existir) fecha o card, para a faixa entrar.
  const stripOn = Boolean(strip);
  const hadStrip = useRef(stripOn);
  useEffect(() => {
    if (stripOn && !hadStrip.current) onOpenChange(null);
    hadStrip.current = stripOn;
  }, [stripOn, onOpenChange]);

  useEffect(() => {
    if (!layout || ready) return;
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, [layout, ready]);

  useLayoutEffect(() => {
    const root = shellRef.current;
    const outer = outerRef.current;
    if (!root || !outer) return;
    const measure = () => {
      const row = root.querySelector<HTMLElement>("[data-dock-row]");
      const stripNode = root.querySelector<HTMLElement>("[data-dock-strip]");
      const widths: Record<string, number> = {};
      const heights: Record<string, number> = {};
      for (const card of root.querySelectorAll<HTMLElement>(
        "[data-dock-card]",
      )) {
        const id = card.dataset.dockCard ?? "";
        const content = card.querySelector<HTMLElement>(
          "[data-dock-card-content]",
        );
        widths[id] = content?.offsetWidth ?? 0;
        heights[id] = card.offsetHeight;
      }
      // O card aberto pode ter montado neste quadro; garante a chave na medida.
      if (open && heights[open] === undefined) heights[open] = 0;
      const next: Layout = {
        mapWidth: outer.clientWidth,
        row: row?.offsetWidth ?? 0,
        widths,
        heights,
        stripHeight: stripOn ? (stripNode?.offsetHeight ?? 0) : 0,
      };
      setLayout((current) =>
        current && sameLayout(current, next) ? current : next,
      );
      const parent = outer.parentElement;
      if (parent && onMeasure) {
        const parentBox = parent.getBoundingClientRect();
        const box = root.getBoundingClientRect();
        onMeasure({
          width: box.width,
          height: box.height,
          edge: Math.max(0, parentBox.bottom - box.bottom),
        });
      }
    };
    measure();
    // A fileira pode ainda estar com largura 0 neste quadro; mede de novo no próximo.
    const frame = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(root);
    for (const node of root.querySelectorAll<HTMLElement>(
      "[data-dock-row], [data-dock-strip], [data-dock-card], [data-dock-card-content]",
    )) {
      observer.observe(node);
    }
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      observer.disconnect();
    };
  }, [open, stripOn, onMeasure]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!shellRef.current?.contains(event.target as Node)) onOpenChange(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      const id = open;
      onOpenChange(null);
      triggers.current.get(id)?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  const prevOpen = useRef<string | null>(null);
  useEffect(() => {
    if (!open || open === prevOpen.current) {
      prevOpen.current = open;
      return;
    }
    prevOpen.current = open;
    const frame = requestAnimationFrame(() => {
      const root = document.getElementById(`dock-card-${open}`);
      if (!root) return;
      const target =
        root.querySelector<HTMLElement>("[data-dock-autofocus]") ??
        root.querySelector<HTMLElement>("input:not([disabled])") ??
        root.querySelector<HTMLElement>(
          '[role="radio"][data-state="checked"]',
        ) ??
        root;
      // Sem preventScroll o foco rola o recorte e corta o topo (a opção "Claro").
      target.focus({ preventScroll: true });
      for (
        let node: HTMLElement | null = root;
        node;
        node = node.parentElement
      ) {
        if (
          node.dataset.dockRegion !== undefined ||
          node === shellRef.current
        ) {
          node.scrollTop = 0;
        }
      }
      for (const node of root.querySelectorAll<HTMLElement>(
        "[data-dock-card-content]",
      )) {
        node.scrollTop = 0;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const grow = reduce ? { duration: 0 } : { duration: 0.5, ease: EASE };
  const fade = reduce ? { duration: 0 } : { duration: 0.3, ease: EASE };
  const rise = reduce
    ? { duration: 0 }
    : { duration: 0.4, delay: 0.15, ease: EASE };
  const width =
    layout &&
    layout.mapWidth > 0 &&
    (layout.mapWidth < DOCK_MOBILE_MAX || layout.row > 0)
      ? dockWidth({
          mapWidth: layout.mapWidth,
          row: layout.row,
          panel: open ? (layout.widths[open] ?? 0) : 0,
          strip: showStrip,
        })
      : undefined;
  const regionHeight = !layout
    ? 0
    : open
      ? (layout.heights[open] ?? 0)
      : showStrip
        ? layout.stripHeight
        : 0;

  const api = useMemo<DockApi>(
    () => ({ open, suppressed: open !== null, toggle, registerTrigger }),
    [open, toggle, registerTrigger],
  );

  return (
    <DockContext.Provider value={api}>
      <div
        ref={outerRef}
        className="pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4"
        style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        <motion.div
          ref={shellRef}
          initial={false}
          animate={{ width: width ?? "auto" }}
          transition={ready ? grow : { duration: 0 }}
          style={{ visibility: layout ? "visible" : "hidden" }}
          className="pointer-events-auto overflow-clip rounded-[10px] border border-border bg-background shadow-md max-md:rounded-[6px]"
        >
          <motion.div
            data-dock-region
            initial={false}
            animate={{ height: regionHeight }}
            transition={ready ? grow : { duration: 0 }}
            className="relative max-h-[calc(100dvh-8.5rem)] overflow-clip"
          >
            {strip ? (
              <div
                data-dock-strip
                className={cn(
                  "w-full",
                  showStrip
                    ? "relative"
                    : "pointer-events-none absolute inset-x-0 top-0",
                )}
              >
                <motion.div
                  initial={false}
                  animate={
                    showStrip
                      ? { opacity: 1, y: 0, filter: "blur(0px)" }
                      : { opacity: 0, y: 8, filter: "blur(4px)" }
                  }
                  transition={showStrip ? rise : fade}
                  className="px-3 pt-3"
                >
                  {strip}
                </motion.div>
              </div>
            ) : null}
            {cards}
          </motion.div>
          <Toolbar.Root
            aria-label={label}
            orientation="horizontal"
            className="flex w-full justify-center-safe overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            onClickCapture={(event) => {
              const target = event.target;
              if (!(target instanceof Element)) return;
              if (target.closest("[data-dock-panel]")) return;
              if (target.closest("button")) onOpenChange(null);
            }}
          >
            <div
              data-dock-row
              className="flex w-max items-center gap-1 px-2 py-1.5 max-md:px-3 max-md:py-2"
            >
              {buttons}
            </div>
          </Toolbar.Root>
        </motion.div>
      </div>
    </DockContext.Provider>
  );
}

const DOCK_BUTTON =
  "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4";

export function DockButton({
  label,
  children,
  panel,
  pressed,
  emphasis = "accent",
  unavailable,
  onClick,
}: {
  label: string;
  children: ReactNode;
  /** Abre um card. Sem isso, o botão é uma ação e fecha o card aberto. */
  panel?: string;
  pressed?: boolean;
  /** Comparar ligado usa o destaque escuro; o resto usa o fundo claro. */
  emphasis?: "accent" | "primary";
  /** Com motivo, o botão fica inacessível mas o tooltip explica o porquê. */
  unavailable?: string;
  onClick?: () => void;
}) {
  const dock = useDock();
  const ref = useCallback(
    (node: HTMLButtonElement | null) => {
      if (panel) dock.registerTrigger(panel, node);
    },
    [dock, panel],
  );
  const open = panel !== undefined && dock.open === panel;
  const button = (
    <Toolbar.Button
      ref={ref}
      type="button"
      aria-label={label}
      aria-expanded={panel ? open : undefined}
      aria-controls={panel ? `dock-card-${panel}` : undefined}
      aria-pressed={pressed}
      aria-disabled={unavailable ? true : undefined}
      data-open={open || undefined}
      data-dock-panel={panel}
      onClick={(event) => {
        if (unavailable) {
          event.preventDefault();
          return;
        }
        if (panel) dock.toggle(panel);
        onClick?.();
      }}
      className={cn(
        DOCK_BUTTON,
        unavailable &&
          "cursor-not-allowed text-muted-foreground/40 hover:bg-transparent",
        !unavailable &&
          pressed &&
          emphasis === "primary" &&
          "bg-primary text-primary-foreground hover:bg-primary/90",
        !unavailable &&
          (open || (pressed && emphasis === "accent")) &&
          "bg-accent text-foreground",
      )}
    >
      {children}
    </Toolbar.Button>
  );
  return (
    <ControlTooltip
      label={unavailable ?? label}
      side="top"
      variant="control"
      closed={dock.suppressed}
    >
      {button}
    </ControlTooltip>
  );
}

export function DockSeparator() {
  return <Toolbar.Separator className="mx-1.5 h-5 w-px shrink-0 bg-border" />;
}

export function DockCard({
  id,
  fill = false,
  children,
}: {
  id: string;
  /** Ocupa a largura da barra, em vez de encolher no conteúdo. */
  fill?: boolean;
  children: ReactNode;
}) {
  const dock = useDock();
  const open = dock.open === id;
  const rise = useReducedMotion()
    ? { duration: 0 }
    : { duration: 0.4, delay: 0.15, ease: EASE };
  const fade = useReducedMotion()
    ? { duration: 0 }
    : { duration: 0.15, ease: EASE };
  return (
    <div
      id={`dock-card-${id}`}
      data-dock-card={id}
      tabIndex={-1}
      inert={!open}
      aria-hidden={!open}
      className={cn(
        "absolute inset-x-0 top-0 w-full outline-none",
        open ? "z-10" : "pointer-events-none",
      )}
    >
      <motion.div
        initial={false}
        animate={
          open
            ? { opacity: 1, y: 0, filter: "blur(0px)" }
            : { opacity: 0, y: 8, filter: "blur(4px)" }
        }
        transition={open ? rise : fade}
      >
        <div
          data-dock-card-content
          className={cn(
            fill ? "w-full" : "w-full md:w-max",
            "max-h-[calc(100dvh-8.5rem)] overflow-y-auto overscroll-contain",
          )}
        >
          {children}
        </div>
      </motion.div>
    </div>
  );
}
