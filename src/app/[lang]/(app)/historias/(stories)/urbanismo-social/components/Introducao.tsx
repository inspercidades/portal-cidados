"use client";

import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";

import { comDestaques } from "./rich-text";

/**
 * Introdução: o conceito de urbanismo social, logo depois da capa e antes da
 * história de Medellín.
 */
export function Introducao() {
  const copy = useStoryCopy<UrbanismoSocialCopy>();

  return (
    <section className="texto">
      <div className="texto__coluna">
        {copy.intro.paragraphs.map((p) => (
          <p key={p.slice(0, 40)}>{comDestaques(p)}</p>
        ))}
      </div>
    </section>
  );
}
