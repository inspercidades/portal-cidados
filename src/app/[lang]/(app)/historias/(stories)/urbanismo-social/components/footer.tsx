"use client";

import StoryFooter from "@/app/[lang]/(app)/historias/components/StoryFooter";
import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";
import { useLocale } from "@/i18n/use-locale";
import { getStoryFooterContent } from "@/lib/data/story-resources";

/** Placeholders até haver datasets/layers/scripts no catálogo. */
const LOREM_RESOURCES = [
  { title: "Lorem ipsum dolor sit amet", href: "#" },
  { title: "Consectetur adipiscing elit", href: "#" },
] as const;

export default function Footer() {
  const copy = useStoryCopy<UrbanismoSocialCopy>();
  const content = getStoryFooterContent(useLocale(), "urbanismo-social");

  return (
    <div className="relative z-10">
      <StoryFooter
        {...content}
        databases={[...LOREM_RESOURCES]}
        georeferenced={[...LOREM_RESOURCES]}
        scripts={[...LOREM_RESOURCES]}
        realizacao={[
          {
            src: "/centro_estudos_cidades.png",
            alt: copy.footer.centerAlt,
            href: "https://www.insper.edu.br/pt/pesquisa/centro-de-estudos-das-cidades",
            width: 1505,
            height: 588,
            className: "h-14 w-auto brightness-0 invert lg:h-18",
          },
          {
            src: "/portal_cidados_icon.png",
            alt: copy.footer.portalAlt,
            href: "/",
            width: 699,
            height: 224,
          },
        ]}
      />
    </div>
  );
}
