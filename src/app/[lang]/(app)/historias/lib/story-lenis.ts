import type Lenis from "lenis";

/**
 * Lenis próprio de uma história (ex.: urbanismo-social), quando ela não usa
 * só o ReactLenis da raiz. O botão de topo consulta isto antes do Lenis global.
 */
let storyLenis: Lenis | null = null;

export function setStoryLenis(lenis: Lenis | null) {
  storyLenis = lenis;
}

export function getStoryLenis() {
  return storyLenis;
}
