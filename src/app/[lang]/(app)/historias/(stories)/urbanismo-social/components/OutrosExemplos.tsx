"use client";

import { useEffect, useRef, useState } from "react";

import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";

/** Paths e créditos estruturais; textos vêm do i18n. */
export const EXEMPLO_FOTOS = [
  {
    src: "/historias/urbanismo-social/fotos/usina-da-paz-santarem.jpg",
    credit: "Agência Pará",
  },
  {
    src: "/historias/urbanismo-social/fotos/compaz-eduardo-campos.jpg",
    credit:
      "Murilo Cavalcanti, Conexão Recife Medellín Compaz (Recife: CEPE, 2022)",
  },
  {
    src: "/historias/urbanismo-social/fotos/utopia-teotongo-aerea.jpg",
    credit: "Cortesia da Alcaldía Iztapalapa, Subdirección de Proyectos",
  },
  {
    src: "/historias/urbanismo-social/fotos/barrio-mugica.jpg",
    credit: "GCBA, CC BY 2.5 AR, via Wikimedia Commons",
  },
] as const;

/**
 * Outras experiências de urbanismo social na América Latina.
 */
export function OutrosExemplos() {
  const copy = useStoryCopy<UrbanismoSocialCopy>();
  const [ativo, setAtivo] = useState(0);
  const listaRef = useRef<HTMLOListElement>(null);
  const items = copy.exemplos.items;

  useEffect(() => {
    const nodes =
      listaRef.current?.querySelectorAll<HTMLElement>("[data-exemplo]");
    if (!nodes?.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting)
            setAtivo(Number(e.target.getAttribute("data-exemplo")));
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );
    for (const n of nodes) observer.observe(n);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="exemplos">
      <div className="exemplos__intro">
        {copy.exemplos.intro.map((p) => (
          <p key={p.slice(0, 40)}>{p}</p>
        ))}
      </div>

      <div className="exemplos__scrolly">
        <ol ref={listaRef} className="exemplos__lista">
          {items.map((e, i) => (
            <li
              key={e.nome}
              data-exemplo={i}
              className={`exemplo${i === ativo ? " exemplo--on" : ""}`}
            >
              <p className="exemplo__lugar">{e.lugar}</p>
              <h3>{e.nome}</h3>
              <p>{e.texto}</p>
            </li>
          ))}
        </ol>

        <div className="exemplos__palco">
          <div className="exemplos__fotos">
            {items.map((e, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={EXEMPLO_FOTOS[i].src}
                className={`exemplos__foto${i === ativo ? " exemplos__foto--on" : ""}`}
                src={EXEMPLO_FOTOS[i].src}
                alt={i === ativo ? e.foto.alt : ""}
                aria-hidden={i === ativo ? undefined : true}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
