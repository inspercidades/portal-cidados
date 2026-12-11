"use client";

import StoryFooter from "@/app/[lang]/(app)/historias/components/StoryFooter";
import type { IlhasCopy } from "@/i18n/messages/stories/ilhas-de-calor";
import { useStoryCopy } from "@/i18n/story-copy";
import { useLocale } from "@/i18n/use-locale";
import { getStoryFooterContent } from "@/lib/data/story-resources";
import redesMare from "../assets/redes_mare.png";

export default function Footer() {
  const copy = useStoryCopy<IlhasCopy>();
  const content = getStoryFooterContent(useLocale(), "ilhas-de-calor");

  return (
    <StoryFooter
      {...content}
      realizacao={[
        {
          src: "/centro_estudos_cidades.png",
          alt: copy.footer.logos.centro,
          href: "https://www.insper.edu.br/pt/pesquisa/centro-de-estudos-das-cidades",
          width: 1505,
          height: 588,
          className: "h-14 lg:h-18 w-auto brightness-0 invert",
        },
        {
          src: "/portal_cidados_icon.png",
          alt: copy.footer.logos.portal,
          href: "/",
          width: 699,
          height: 224,
        },
      ]}
      parceiros={[
        {
          src: redesMare.src,
          alt: copy.footer.logos.redes,
          href: "https://www.redesdamare.org.br/",
          className: "h-14 lg:h-18 w-auto brightness-0 invert",
        },
      ]}
    />
  );
}
