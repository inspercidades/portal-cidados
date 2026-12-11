"use client";

import StoryFooter from "@/app/[lang]/(app)/historias/components/StoryFooter";
import type { SaudeCopy } from "@/i18n/messages/stories/desigualdades-em-saude-sp";
import { useStoryCopy } from "@/i18n/story-copy";
import { useLocale } from "@/i18n/use-locale";
import { getStoryFooterContent } from "@/lib/data/story-resources";
import umaneLogo from "../assets/logo-umane.svg";

export default function Footer() {
  const copy = useStoryCopy<SaudeCopy>();
  const content = getStoryFooterContent(
    useLocale(),
    "desigualdades-em-saude-sp",
  );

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
      parceiros={[
        {
          src: umaneLogo.src,
          alt: copy.footer.umaneAlt,
          href: "https://umane.org.br/",
          className: "h-5 lg:h-7 w-auto brightness-0 invert",
        },
      ]}
    />
  );
}
