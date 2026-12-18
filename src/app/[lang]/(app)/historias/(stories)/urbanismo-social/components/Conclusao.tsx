"use client";

import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";

export function Conclusao() {
  const copy = useStoryCopy<UrbanismoSocialCopy>();

  return (
    <section className="texto texto--apos-exemplos">
      <div className="texto__coluna">
        <h2 className="texto__titulo">{copy.conclusao.title}</h2>
        {copy.conclusao.paragraphs.map((p) => (
          <p key={p.slice(0, 40)}>{p}</p>
        ))}
      </div>
    </section>
  );
}
