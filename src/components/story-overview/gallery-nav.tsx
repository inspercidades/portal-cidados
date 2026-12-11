"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { chrome } from "@/i18n/messages/chrome";
import { useLocale } from "@/i18n/use-locale";

/**
 * Setas da faixa de imagens. Ficam na linha de "Ver história", então alcançam
 * o carrossel pelo id. Um passo é a largura de uma imagem mais o vão de 12px.
 * Sem scroll suave: o Lenis cancela a animação do navegador, e animar à mão
 * briga com o snap.
 */
export function GalleryNav({ targetId }: { targetId: string }) {
  const copy = chrome[useLocale()].storyOverview;
  const [canScroll, setCanScroll] = useState(false);

  useEffect(() => {
    const scroller = document.getElementById(targetId);
    if (!scroller) return;
    const measure = () =>
      setCanScroll(scroller.scrollWidth > scroller.clientWidth + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    for (const child of scroller.children) observer.observe(child);
    return () => observer.disconnect();
  }, [targetId]);

  const step = (direction: 1 | -1) => {
    const scroller = document.getElementById(targetId);
    if (!scroller) return;
    const card = scroller.firstElementChild;
    const amount =
      card instanceof HTMLElement
        ? card.offsetWidth + 12
        : scroller.clientWidth;
    scroller.scrollLeft += direction * amount;
  };

  if (!canScroll) return null;

  return (
    <div className="flex items-center text-foreground">
      <button
        type="button"
        onClick={() => step(-1)}
        aria-label={copy.previousImage}
        className="cursor-pointer p-1 transition-opacity hover:opacity-60"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => step(1)}
        aria-label={copy.nextImage}
        className="-mr-1 cursor-pointer p-1 transition-opacity hover:opacity-60"
      >
        <ArrowRight className="h-5 w-5" />
      </button>
    </div>
  );
}
