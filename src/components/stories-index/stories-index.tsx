"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { RisingText } from "@/components/rising-text";
import { StoryCycleMedia } from "@/components/story-media";
import { chrome } from "@/i18n/messages/chrome";
import { listingCopy } from "@/i18n/messages/listings";
import { localeHref } from "@/i18n/routing";
import { useLocale } from "@/i18n/use-locale";
import {
  getStoryListings,
  type StoryListing,
  storySlug,
} from "@/lib/data/stories";
import {
  isPlainClick,
  navigateWithHero,
  readRememberedStory,
  STORY_CARD_ATTR,
} from "@/lib/story-transition";

const CARD_GAP_PX = 12;
/** A história ativa para na segunda posição, contando da esquerda. */
const FOCUS_SLOT = 1;
/**
 * A fileira é circular, mas o DOM não cresce com ela: um conjunto fixo de
 * cards é reaproveitado. Cada card guarda um número absoluto (pode ser
 * negativo) e mostra a história `número mod total`. Quando um card sai pela
 * esquerda, já fora da tela, ele reaparece na direita com o próximo número.
 */
const POOL_SIZE = 9;
/** Cards mantidos atrás da história ativa antes de reciclar. */
const CARDS_BEHIND = 3;

/** Frequência da mola (rad/s): maior = mais rápido. Amortecimento crítico. */
const SPRING_OMEGA = 13;
const SPRING_STEP_S = 0.008;
const SETTLE_POSITION = 0.0005;
const SETTLE_VELOCITY = 0.005;

const DRAG_THRESHOLD_PX = 6;
const VELOCITY_WINDOW_MS = 100;
const VELOCITY_STALE_MS = 80;
/** Quanto do movimento o arrasto ainda percorre depois de solto. */
const FLING_SECONDS = 0.18;
const MAX_FLING_CARDS = 3;
const MAX_VELOCITY = 14;

const WHEEL_IDLE_MS = 110;
/** Gesto de roda/trackpad menor que isso volta ao card de partida. */
const WHEEL_MIN_CARDS = 0.12;

const mod = (value: number, size: number) => ((value % size) + size) % size;
const clamp = (value: number, limit: number) =>
  Math.min(limit, Math.max(-limit, value));

/** Número absoluto da história que o card `slot` mostra quando `current` é o ativo. */
const slotNumber = (slot: number, current: number) =>
  current - CARDS_BEHIND + mod(slot - current + CARDS_BEHIND, POOL_SIZE);

/** Antes da hidratação (e sem JS) os cards já nascem na posição de repouso. */
const INITIAL_TRANSFORMS = Array.from({ length: POOL_SIZE }, (_, slot) => ({
  transform: `translate3d(calc(${FOCUS_SLOT + slotNumber(slot, 0)} * (var(--card-w) + var(--card-gap))), 0, 0)`,
}));

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type IndexStory = StoryListing & {
  title: string;
  subtitle: string;
  slug: string;
};

export function StoriesIndex() {
  const lang = useLocale();
  const router = useRouter();
  const copy = chrome[lang].storiesIndex;

  const stories = useMemo<IndexStory[]>(
    () =>
      getStoryListings().map((story) => {
        const text = listingCopy(lang, story.id);
        return {
          ...story,
          title: text.title,
          subtitle: text.subtitle ?? "",
          slug: storySlug(story.href),
        };
      }),
    [lang],
  );
  const count = stories.length;

  /** Número absoluto da história ativa; a história é `current mod count`. */
  const [current, setCurrent] = useState(0);
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const activeIndex = count ? mod(current, count) : 0;
  const story = stories[activeIndex];

  const panelRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const slotRefs = useRef<(HTMLLIElement | null)[]>([]);
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const stepRef = useRef(0);
  const currentRef = useRef(0);
  const activeIndexRef = useRef(0);

  // Estado da animação. Tudo em refs: o frame mexe no DOM sem passar pelo React.
  const positionRef = useRef(0);
  const velocityRef = useRef(0);
  const targetRef = useRef(0);
  const animatingRef = useRef(false);
  const frameRef = useRef(0);
  const lastTimeRef = useRef(0);

  activeIndexRef.current = activeIndex;

  const paint = useCallback(() => {
    const step = stepRef.current;
    if (!step || !count) return;
    const position = positionRef.current;
    const round = Math.round(position);
    if (round !== currentRef.current) {
      currentRef.current = round;
      setCurrent(round);
    }
    // Pixel inteiro: translate subpixel + will-change deixa a imagem embassada.
    for (let slot = 0; slot < POOL_SIZE; slot += 1) {
      const element = slotRefs.current[slot];
      if (!element) continue;
      const offset = FOCUS_SLOT + slotNumber(slot, round) - position;
      const x = Math.round(offset * step);
      element.style.transform = `translate3d(${x}px, 0, 0)`;
    }
  }, [count]);

  const tick = useCallback(
    (now: number) => {
      frameRef.current = 0;
      if (animatingRef.current) {
        const elapsed = Math.min(
          0.05,
          Math.max(0, (now - lastTimeRef.current) / 1000),
        );
        lastTimeRef.current = now;
        const steps = Math.max(1, Math.ceil(elapsed / SPRING_STEP_S));
        const h = elapsed / steps;
        let position = positionRef.current;
        let velocity = velocityRef.current;
        const target = targetRef.current;
        for (let i = 0; i < steps; i += 1) {
          const acceleration =
            SPRING_OMEGA * SPRING_OMEGA * (target - position) -
            2 * SPRING_OMEGA * velocity;
          velocity += acceleration * h;
          position += velocity * h;
        }
        if (
          Math.abs(target - position) < SETTLE_POSITION &&
          Math.abs(velocity) < SETTLE_VELOCITY
        ) {
          position = target;
          velocity = 0;
          animatingRef.current = false;
        }
        positionRef.current = position;
        velocityRef.current = velocity;
      }
      paint();
      if (animatingRef.current) frameRef.current = requestAnimationFrame(tick);
    },
    [paint],
  );

  const schedule = useCallback(() => {
    if (frameRef.current) return;
    lastTimeRef.current = performance.now();
    frameRef.current = requestAnimationFrame(tick);
  }, [tick]);

  /** Leva a fileira até um número absoluto, pelo caminho mais curto. */
  const goTo = useCallback(
    (target: number) => {
      if (!count) return;
      targetRef.current = target;
      if (prefersReducedMotion()) {
        positionRef.current = target;
        velocityRef.current = 0;
        animatingRef.current = false;
        paint();
        return;
      }
      animatingRef.current = true;
      schedule();
    },
    [count, paint, schedule],
  );

  const goBy = useCallback(
    (delta: number) => goTo(Math.round(targetRef.current) + delta),
    [goTo],
  );

  const measure = useCallback(() => {
    const card = slotRefs.current[0];
    const track = trackRef.current;
    const panel = panelRef.current;
    if (!card || !track || !panel) return;
    const gap = Number.parseFloat(
      getComputedStyle(track).getPropertyValue("--card-gap"),
    );
    const resolvedGap = Number.isFinite(gap) ? gap : CARD_GAP_PX;
    // Largura CSS em calc gera subpixel; forçar px inteiro evita blur no compositor.
    panel.style.removeProperty("--card-w");
    const width = Math.round(card.getBoundingClientRect().width);
    panel.style.setProperty("--card-w", `${width}px`);
    stepRef.current = width + resolvedGap;
  }, []);

  const restoredRef = useRef(false);
  useLayoutEffect(() => {
    measure();
    if (!restoredRef.current && count) {
      restoredRef.current = true;
      const slug = readRememberedStory();
      const index = slug ? stories.findIndex((item) => item.slug === slug) : -1;
      if (index >= 0) {
        positionRef.current = index;
        targetRef.current = index;
      }
    }
    paint();
  }, [measure, paint, stories, count]);

  useEffect(() => {
    const panel = panelRef.current;
    const card = slotRefs.current[0];
    if (!panel || !card) return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        measure();
        paint();
      });
    });
    observer.observe(panel);
    observer.observe(card);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [measure, paint]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
      document.body.style.cursor = "";
    },
    [],
  );

  // Roda do mouse e trackpad (horizontal ou vertical) empurram a fileira.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    let start = 0;
    let active = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const settle = () => {
      timer = null;
      active = false;
      const net = targetRef.current - start;
      const cards = Math.abs(net);
      goTo(
        cards < WHEEL_MIN_CARDS
          ? start
          : start + Math.sign(net) * Math.max(1, Math.round(cards)),
      );
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || dragRef.current?.moved) return;
      const step = stepRef.current;
      if (!step) return;
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? panel.clientWidth
            : 1;
      const delta =
        (Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY) * unit;
      if (!delta) return;
      event.preventDefault();
      if (!active) {
        active = true;
        start = Math.round(targetRef.current);
      }
      targetRef.current += delta / step;
      if (prefersReducedMotion()) {
        positionRef.current = targetRef.current;
        paint();
      } else {
        animatingRef.current = true;
        schedule();
      }
      if (timer) clearTimeout(timer);
      timer = setTimeout(settle, WHEEL_IDLE_MS);
    };

    panel.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      panel.removeEventListener("wheel", onWheel);
      if (timer) clearTimeout(timer);
    };
  }, [goTo, paint, schedule]);

  const openStory = (index: number, media: HTMLElement | null) => {
    const selected = stories[index];
    if (!selected) return;
    const href = localeHref(lang, selected.href);
    if (navigateWithHero(router.push, href, selected.slug, media)) return;
    router.push(href);
  };

  const handleCardClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    number: number,
  ) => {
    const index = mod(number, count);
    if (number !== currentRef.current) {
      event.preventDefault();
      goTo(number);
      return;
    }
    if (!isPlainClick(event)) return;
    const media = event.currentTarget.firstElementChild as HTMLElement | null;
    const href = localeHref(lang, stories[index].href);
    if (navigateWithHero(router.push, href, stories[index].slug, media)) {
      event.preventDefault();
    }
  };

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originPosition: number;
    samples: { time: number; x: number }[];
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const handlePointerDown = (event: React.PointerEvent) => {
    suppressClickRef.current = false;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (!event.isPrimary) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: event.clientX,
      originPosition: positionRef.current,
      samples: [],
      moved: false,
    };
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    const drag = dragRef.current;
    const step = stepRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !step) return;
    if (!drag.moved) {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (Math.abs(dx) < DRAG_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy)) {
        return;
      }
      drag.moved = true;
      // O arrasto assume o controle no ponto exato em que a fileira está.
      drag.originX = event.clientX;
      drag.originPosition = positionRef.current;
      animatingRef.current = false;
      velocityRef.current = 0;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // O ponteiro já foi solto.
      }
      document.body.style.cursor = "grabbing";
    }
    drag.samples.push({ time: event.timeStamp, x: event.clientX });
    while (
      drag.samples.length > 2 &&
      event.timeStamp - drag.samples[0].time > VELOCITY_WINDOW_MS
    ) {
      drag.samples.shift();
    }
    const next = drag.originPosition - (event.clientX - drag.originX) / step;
    positionRef.current = next;
    targetRef.current = next;
    schedule();
  };

  const handlePointerUp = (event: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    const step = stepRef.current;
    if (!drag.moved || !step) return;
    suppressClickRef.current = true;
    document.body.style.cursor = "";

    const first = drag.samples[0];
    const last = drag.samples[drag.samples.length - 1];
    let velocity = 0;
    if (
      first &&
      last &&
      last.time > first.time &&
      event.timeStamp - last.time < VELOCITY_STALE_MS
    ) {
      velocity = clamp(
        (-(last.x - first.x) / (last.time - first.time) / step) * 1000,
        MAX_VELOCITY,
      );
    }
    const fling = clamp(velocity * FLING_SECONDS, MAX_FLING_CARDS);
    const target = Math.round(positionRef.current + fling);
    if (prefersReducedMotion()) {
      goTo(target);
      return;
    }
    velocityRef.current = velocity;
    goTo(target);
  };

  const focusWithinRef = useRef(false);
  const handleKeyDown = (event: React.KeyboardEvent) => {
    const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
    const backward = event.key === "ArrowLeft" || event.key === "ArrowUp";
    if (!forward && !backward) return;
    event.preventDefault();
    focusWithinRef.current = true;
    goBy(forward ? 1 : -1);
  };

  // A seta move a fileira; o foco acompanha a história ativa.
  // biome-ignore lint/correctness/useExhaustiveDependencies: roda só quando a história ativa muda
  useEffect(() => {
    if (!focusWithinRef.current) return;
    cardRefs.current[activeIndex]?.focus({ preventScroll: true });
  }, [current, activeIndex]);

  if (!count || !story) return null;

  const placeLabel = [story.location, story.period].filter(Boolean).join(" · ");

  return (
    <div className="relative min-h-0 flex-1 bg-background">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: o arrasto é um atalho de ponteiro; teclado e botões cobrem a navegação */}
      <div
        ref={panelRef}
        data-lenis-prevent
        onKeyDown={handleKeyDown}
        onFocus={() => {
          focusWithinRef.current = true;
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            focusWithinRef.current = false;
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          if (!suppressClickRef.current) return;
          suppressClickRef.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        className="absolute inset-0 flex cursor-grab touch-pan-y select-none flex-col justify-center overflow-clip px-4 pb-64 md:px-8 lg:px-12 [--card-gap:8px] [--card-w:calc((100vw-1rem)*0.8)] md:[--card-gap:12px] md:[--card-w:calc((100vw-4rem-2.25rem)/3.25)]"
      >
        <div className="relative -ml-[calc(var(--card-w)+var(--card-gap))] md:-ml-[calc(var(--card-w)*0.5)]">
          <ul
            ref={trackRef}
            aria-label={copy.listLabel}
            className="relative h-(--card-w) list-none"
          >
            {INITIAL_TRANSFORMS.map((initial, slot) => {
              const number = slotNumber(slot, current);
              const index = mod(number, count);
              const item = stories[index];
              if (!item) return null;
              // Só uma cópia de cada história é "de verdade": as demais são
              // repetição visual para preencher a fileira.
              const primary =
                number - current >= -1 && number - current < count - 1;
              const isActive = number === current;
              return (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: o card é reaproveitado entre histórias, a identidade é a vaga
                  key={slot}
                  ref={(element) => {
                    slotRefs.current[slot] = element;
                  }}
                  aria-hidden={primary ? undefined : true}
                  style={initial}
                  className="absolute top-0 left-0 w-(--card-w)"
                >
                  <Link
                    href={localeHref(lang, item.href)}
                    ref={
                      primary
                        ? (element) => {
                            cardRefs.current[index] = element;
                          }
                        : undefined
                    }
                    tabIndex={isActive ? undefined : -1}
                    draggable={false}
                    onClick={(event) => handleCardClick(event, number)}
                    onMouseEnter={() => setHoveredSlot(slot)}
                    onMouseLeave={() =>
                      setHoveredSlot((value) => (value === slot ? null : value))
                    }
                    aria-label={primary ? item.title : undefined}
                    aria-current={isActive ? "true" : undefined}
                    className="block w-full outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <CardImage
                      images={item.images}
                      active={hoveredSlot === slot}
                      slug={primary ? item.slug : undefined}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="absolute inset-x-0 top-full pt-5 pl-[calc(var(--card-w)+var(--card-gap))]">
            <div className="absolute top-5 right-0 flex items-center justify-end text-foreground max-md:hidden">
              <button
                type="button"
                onClick={() => goBy(-1)}
                aria-label={copy.previousStory}
                className="cursor-pointer p-1 transition-opacity hover:opacity-60"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => goBy(1)}
                aria-label={copy.nextStory}
                className="-mr-1 cursor-pointer p-1 transition-opacity hover:opacity-60"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>

            <Link
              key={story.href}
              href={localeHref(lang, story.href)}
              onClick={(event) => {
                if (!isPlainClick(event)) return;
                event.preventDefault();
                openStory(
                  activeIndex,
                  cardRefs.current[activeIndex]
                    ?.firstElementChild as HTMLElement | null,
                );
              }}
              className="group block w-[calc(100vw-2rem)] md:w-(--card-w)"
            >
              <p className="font-gt-ultra-fine text-[1.375rem] leading-tight tracking-tight text-foreground lg:text-[1.75rem]">
                <RisingText text={story.title} />
                {story.subtitle ? (
                  <>
                    {" "}
                    <RisingText text={story.subtitle} delayMs={120} />
                  </>
                ) : null}
              </p>
              {placeLabel ? (
                <span className="mt-1 block font-inter text-xs font-normal text-foreground/45 md:text-sm">
                  <RisingText text={placeLabel} delayMs={240} />
                </span>
              ) : null}
              <span className="mt-5 inline-flex items-center gap-0.5 font-inter text-xs font-semibold text-foreground md:text-sm">
                <span className="underline-offset-4 group-hover:underline">
                  {copy.open}
                </span>
                <ArrowUpRight
                  className="size-3 md:size-3.5"
                  strokeWidth={2.25}
                  aria-hidden="true"
                />
              </span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function CardImage({
  images,
  active,
  slug,
}: {
  images: readonly string[];
  active: boolean;
  slug?: string;
}) {
  if (!images[0]) return null;
  return (
    <div
      {...(slug ? { [STORY_CARD_ATTR]: slug } : {})}
      className="pointer-events-none relative aspect-square w-full overflow-hidden bg-muted"
    >
      <StoryCycleMedia
        images={images}
        active={active}
        alt=""
        eager
        sizes="100vw"
      />
    </div>
  );
}
