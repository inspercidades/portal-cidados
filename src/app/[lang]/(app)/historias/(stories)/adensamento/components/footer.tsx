"use client";

import StoryFooter from "@/app/[lang]/(app)/historias/components/StoryFooter";
import type { AdensamentoCopy } from "@/i18n/messages/stories/adensamento";
import { useStoryCopy } from "@/i18n/story-copy";
import { useLocale } from "@/i18n/use-locale";
import { getStoryFooterContent } from "@/lib/data/story-resources";

export default function Footer() {
  const copy = useStoryCopy<AdensamentoCopy>();
  const content = getStoryFooterContent(useLocale(), "adensamento");

  return (
    <StoryFooter
      {...content}
      realizacao={[
        {
          src: "/centro_estudos_cidades.png",
          alt: copy.footer.centerAlt,
          href: "https://www.insper.edu.br/pt/pesquisa/centro-de-estudos-das-cidades",
          width: 1505,
          height: 588,
          className: "h-14 lg:h-18 w-auto brightness-0 invert",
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
  );
}
