import { useEffect, useState } from "react";

/**
 * Devolve o id do capítulo cujo marcador está no meio da tela.
 *
 * A faixa de ativação é uma linha fina no centro do viewport — o `rootMargin`
 * recorta 45% em cima e 45% embaixo. Com isso só um marcador fica ativo por
 * vez, e a virada acontece quando o cartão chega ao meio da leitura, não
 * quando ele apenas encosta na borda da tela.
 *
 * Os marcadores são qualquer elemento com `data-chapter` — a busca é feita no
 * DOM já montado, então o efeito precisa rodar depois do commit (useEffect).
 */
export function useActiveChapter(defaultId: string) {
  const [active, setActive] = useState(defaultId);

  useEffect(() => {
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>("[data-chapter]"),
    );
    if (nodes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.getAttribute("data-chapter");
          if (entry.isIntersecting && id) setActive(id);
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );

    for (const node of nodes) observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return active;
}
