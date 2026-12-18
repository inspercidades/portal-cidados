"use client";

import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";

/**
 * Créditos das fontes do mapa. As licenças exigem crédito visível.
 */
export function Credits() {
  const copy = useStoryCopy<UrbanismoSocialCopy>();

  return <footer className="credits">{copy.credits.mapAttribution}</footer>;
}
