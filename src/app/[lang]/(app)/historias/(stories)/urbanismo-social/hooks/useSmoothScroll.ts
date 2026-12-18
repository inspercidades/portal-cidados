import Lenis from "lenis";
import { useEffect } from "react";

import { usePreloadReady } from "../components/preload-wrapper";

/**
 * Rolagem suave com inércia (Lenis). A roda do mouse deixa de pular de 100 em
 * 100 px e passa a deslizar, o que dá ao leitor tempo de acompanhar a câmera.
 * O scroll continua nativo (window.scrollY), então o resto do app não muda.
 * Quem pediu menos movimento fica com a rolagem padrão do navegador.
 *
 * Espera o preload liberar a página — senão o Lenis sincroniza com o scroll
 * restaurado no rodapé e “ganha” do pin para o topo.
 */
export function useSmoothScroll() {
  const preloadReady = usePreloadReady();

  useEffect(() => {
    if (!preloadReady) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    window.scrollTo(0, 0);

    const lenis = new Lenis({
      duration: 1.4,
      wheelMultiplier: 0.8,
    });
    lenis.scrollTo(0, { immediate: true });

    let frame = requestAnimationFrame(function raf(time) {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    });

    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, [preloadReady]);
}
