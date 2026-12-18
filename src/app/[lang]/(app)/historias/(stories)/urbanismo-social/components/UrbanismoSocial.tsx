"use client";

import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";

import { Principios } from "./Principios";

/**
 * Conceito de urbanismo social e os 10 princípios fundantes.
 */
export function UrbanismoSocial() {
  const copy = useStoryCopy<UrbanismoSocialCopy>();

  return (
    <section className="texto">
      <div className="texto__coluna">
        {copy.urbanismoSocial.paragraphs.map((p) => (
          <p key={p.slice(0, 40)}>{p}</p>
        ))}
      </div>

      <Principios principios={[...copy.principios]} />
    </section>
  );
}
