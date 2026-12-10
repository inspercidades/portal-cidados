"use client";

import StoryFooter, {
  toGeoreferencedEntries,
} from "@/app/[lang]/(app)/historias/components/StoryFooter";
import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { useStoryCopy } from "@/i18n/story-copy";
import { useLocale } from "@/i18n/use-locale";

const georeferencedLayers = [
  { city: "São Paulo", id: "bem_estar_linha6" },
  { city: "São Paulo", id: "bem_estar_adensamento" },
  { city: "São Paulo", id: "densidade_empregos_zona_od" },
  { city: "São Paulo", id: "densidade_trabalhadores_zona_od" },
  { city: "São Paulo", id: "preco_itbi_zona_od" },
  { city: "São Paulo", id: "salarios_zona_od" },
];

const scripts = [
  {
    title: "transporte_versus_adensamento",
    href: "https://github.com/inspercidades/transporte_versus_adensamento",
  },
];

export default function Footer() {
  const copy = useStoryCopy<HabitacaoCopy>();
  const locale = useLocale();
  const footer = copy.footer;

  return (
    <StoryFooter
      studyDetail={{
        description: footer.description,
        documentType: footer.documentType,
        institution: footer.institution,
        extraLines: [footer.program],
        year: 2026,
      }}
      realizacao={[
        {
          src: "/centro_estudos_cidades.png",
          alt: footer.centerAlt,
          href: "https://www.insper.edu.br/pt/pesquisa/centro-de-estudos-das-cidades",
          width: 1505,
          height: 588,
          className: "h-14 w-auto brightness-0 invert lg:h-18",
        },
        {
          src: "/portal_cidados_icon.png",
          alt: footer.portalAlt,
          href: "/",
          width: 699,
          height: 224,
        },
      ]}
      teams={[
        {
          title: footer.studyTeam,
          members: [
            { role: footer.author, names: "Vitor Theodoro Carboni" },
            { role: footer.advisor, names: "Adriano Borges Costa" },
          ],
        },
        {
          title: footer.vizTeam,
          members: [
            { role: footer.coordinator, names: "Adriano Borges Costa" },
            { role: footer.writer, names: "Caio Jacintho" },
            { role: footer.dataTreatment, names: "Vinicius Oike" },
            { role: footer.designer, names: "Pedro Meneghel" },
            { role: footer.development, names: "Lucas Tavares" },
          ],
        },
      ]}
      georeferenced={toGeoreferencedEntries(locale, georeferencedLayers)}
      scripts={scripts}
    />
  );
}
