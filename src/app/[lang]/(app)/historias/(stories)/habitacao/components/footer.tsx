"use client";

import StoryFooter from "@/app/[lang]/(app)/historias/components/StoryFooter";
import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { useStoryCopy } from "@/i18n/story-copy";

// Links from the paper's references (public/historias/habitacao/artigo_vitor.pdf)
// and from the download scripts in the study repository.
const GEOSAMPA_METADATA =
  "https://metadados.geosampa.prefeitura.sp.gov.br/geonetwork/srv/por/catalog.search#/metadata";
const OD_2023 =
  "https://transparencia.metrosp.com.br/dataset/pesquisa-origem-e-destino-2023-anexos";
const STUDY_REPOSITORY =
  "https://github.com/vitortheodorocarboni/transporte_versus_adensamento";

export default function Footer() {
  const copy = useStoryCopy<HabitacaoCopy>();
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
      databases={[
        { title: footer.sources.od, href: OD_2023 },
        {
          title: footer.sources.itbi,
          href: "https://prefeitura.sp.gov.br/web/fazenda/w/acesso_a_informacao/31501",
        },
        {
          title: footer.sources.iptu,
          href: `${GEOSAMPA_METADATA}/b971efa1-aad5-42f3-ad28-18f1f4efe270`,
        },
        {
          title: footer.sources.gtfs,
          href: "https://www.sptrans.com.br/desenvolvedores/",
        },
        {
          title: footer.sources.osm,
          href: "https://download.geofabrik.de/south-america/brazil/sudeste.html",
        },
        {
          title: footer.sources.pof,
          href: "https://www.ibge.gov.br/estatisticas/sociais/rendimento-despesa-e-consumo/9050-pesquisa-de-orcamentos-familiares.html",
        },
        {
          title: footer.sources.sinapi,
          href: "https://www.ibge.gov.br/estatisticas/economicas/precos-e-custos/9270-sistema-nacional-de-pesquisa-de-custos-e-indices-da-construcao-civil.html",
        },
      ]}
      georeferenced={[
        { title: footer.sources.zones, href: OD_2023 },
        {
          title: footer.sources.zoning,
          href: `${GEOSAMPA_METADATA}/afc0cff0-933f-4bd1-8269-cf4ac3762571`,
        },
        {
          title: footer.sources.plazas,
          href: `${GEOSAMPA_METADATA}/3ee2d4de-1006-4d53-902c-6ee6b3e621c4`,
        },
        {
          title: footer.sources.line6,
          href: `${GEOSAMPA_METADATA}/4d15d6f0-3f4f-4894-af7e-0da7ab19025a`,
        },
      ]}
      scripts={[{ title: footer.sources.study, href: STUDY_REPOSITORY }]}
    />
  );
}
