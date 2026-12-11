"use client";

import StoryFooter from "@/app/[lang]/(app)/historias/components/StoryFooter";
import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { useStoryCopy } from "@/i18n/story-copy";
import { useLocale } from "@/i18n/use-locale";
import { getStoryFooterContent } from "@/lib/data/story-resources";

export default function Footer() {
  const copy = useStoryCopy<HabitacaoCopy>();
  const content = getStoryFooterContent(useLocale(), "habitacao");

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
  );
}
