"use client";

import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";
import { useLocale } from "@/i18n/use-locale";

import { CHAPTERS } from "../config/chapters";
import { EXEMPLO_FOTOS } from "./OutrosExemplos";

/**
 * Fontes de números e datas. Referências bibliográficas ficam no idioma
 * original; rótulos de seção e "uso" vêm do i18n.
 */

type Fonte = {
  referencia: string;
  uso: string;
  link?: string;
};

const CIUDAD_SIN_MUROS =
  "Fajardo, S.; Echeverri, A. Ciudad sin muros: relatos del urbanismo social en Medellín. Medellín: Editorial EAFIT; Tecnológico de Monterrey, 2024.";

const MEDELLIN_URBAM_2010 =
  "In: Hermelin, M.; Echeverri, A.; Giraldo, J. (eds.). Medellín: medio ambiente, urbanismo y sociedad. Medellín: Fondo Editorial Universidad EAFIT; urbam, 2010.";

const GRAFICO_PT: Fonte[] = [
  {
    referencia: `${CIUDAD_SIN_MUROS} Figura 10, com base em Alcaldía de Medellín (2007) e Medellín Cómo Vamos (2018).`,
    uso: "taxa de homicídios de Medellín, 1991–2011.",
  },
  {
    referencia:
      "Medellín Cómo Vamos. Informe de Calidad de Vida y Percepción Ciudadana de Medellín, 2025. Gráfico 65, com dados do Sistema de Información para la Seguridad y la Convivencia (SISC) da Alcaldía de Medellín e as projeções de população pós-Covid do DANE (atualização 2025).",
    uso: "taxa de homicídios de Medellín, 2012–2024. Calculada com a população atualizada, fica um pouco acima da série do livro nos anos em que as duas coincidem.",
    link: "https://www.medellincomovamos.org/wp-content/uploads/2026/01/20251226_INFORME-ICVEPC.pdf",
  },
  {
    referencia:
      "Medellín Cómo Vamos. Medellín presenta menor crecimiento poblacional, más hogares y personas mayores… (Informe de Calidad de Vida 2026), 26/11/2026.",
    uso: "taxa de homicídios de Medellín em 2025 (13,4 por 100 mil habitantes).",
    link: "https://www.medellincomovamos.org/medellin-presenta-menor-crecimiento-poblacional-mas-hogares-y-personas-mayores-y-el-mayor-avance-en-pobreza-y-disminucion-de-desigualdad-entre-las-principales-ciudades-del-pais/",
  },
  {
    referencia:
      "El Tiempo. Las cifras clave y los factores detrás de cómo el 2026 apunta a ser el año menos violento de Medellín en su historia moderna, 15/11/2026.",
    uso: "projeção do SISC para 2026, de cerca de 9 homicídios por 100 mil habitantes, com dados até 5 de novembro.",
    link: "https://www.eltiempo.com/colombia/medellin/las-cifras-clave-y-los-factores-detras-de-como-el-2026-apunta-a-ser-el-ano-menos-violento-de-medellin-en-su-historia-moderna-3600990",
  },
  {
    referencia:
      "UNODC, via Banco Mundial. Intentional homicides (per 100,000 people), indicador VC.IHR.PSRC.P5, atualizado em 11/11/2026.",
    uso: "taxas da Colômbia e do Brasil, 1991–2023 (último ano disponível). A série municipal e as nacionais seguem métodos diferentes e servem para comparar ordens de grandeza.",
    link: "https://data.worldbank.org/indicator/VC.IHR.PSRC.P5",
  },
];

const GRAFICO_EN: Fonte[] = [
  {
    referencia: `${CIUDAD_SIN_MUROS} Figure 10, based on Alcaldía de Medellín (2007) and Medellín Cómo Vamos (2018).`,
    uso: "Medellín homicide rate, 1991–2011.",
  },
  {
    referencia:
      "Medellín Cómo Vamos. Informe de Calidad de Vida y Percepción Ciudadana de Medellín, 2025. Chart 65, with data from the SISC (Alcaldía de Medellín) and post-Covid DANE population projections (2025 update).",
    uso: "Medellín homicide rate, 2012–2024. Recalculated with updated population, it sits slightly above the book series in overlapping years.",
    link: "https://www.medellincomovamos.org/wp-content/uploads/2026/01/20251226_INFORME-ICVEPC.pdf",
  },
  {
    referencia:
      "Medellín Cómo Vamos. Medellín presenta menor crecimiento poblacional… (Informe de Calidad de Vida 2026), 26/11/2026.",
    uso: "Medellín homicide rate in 2025 (13.4 per 100,000 people).",
    link: "https://www.medellincomovamos.org/medellin-presenta-menor-crecimiento-poblacional-mas-hogares-y-personas-mayores-y-el-mayor-avance-en-pobreza-y-disminucion-de-desigualdad-entre-las-principales-ciudades-del-pais/",
  },
  {
    referencia: "El Tiempo. Las cifras clave… 2026…, 15/11/2026.",
    uso: "SISC projection for 2026, about 9 homicides per 100,000 people, with data through November 5.",
    link: "https://www.eltiempo.com/colombia/medellin/las-cifras-clave-y-los-factores-detras-de-como-el-2026-apunta-a-ser-el-ano-menos-violento-de-medellin-en-su-historia-moderna-3600990",
  },
  {
    referencia:
      "UNODC, via World Bank. Intentional homicides (per 100,000 people), indicator VC.IHR.PSRC.P5, updated 11/11/2026.",
    uso: "Colombia and Brazil rates, 1991–2023 (latest available). Municipal and national series use different methods and are for order-of-magnitude comparison.",
    link: "https://data.worldbank.org/indicator/VC.IHR.PSRC.P5",
  },
];

const TEXTOS_PT: Fonte[] = [
  {
    referencia: CIUDAD_SIN_MUROS,
    uso: "os sete PUIs de 2004 a 2011 (figura 32); Medellín como a cidade mais violenta do mundo nos anos 1980 e 1990 (prefácio); homicídios de 1991; milícias, paramilitares e fronteiras invisíveis; lemas de Fajardo; EDU; rua 107 e pontes do PUI Nororiental; concursos dos parques biblioteca.",
  },
  {
    referencia:
      "Texto de referência sobre o urbanismo social em Medellín, fornecido pela equipe do projeto.",
    uso: "o que é o urbanismo social: dimensões urbana, ambiental e social e quatro frentes de atuação; intersetorialidade.",
  },
  {
    referencia: `Echeverri Restrepo, A.; Orsini, F. M. Informalidad y urbanismo social en Medellín. ${MEDELLIN_URBAM_2010}`,
    uso: "PRIMED (1993–2000); PUI Nororiental: investimento, obras e programas sociais; Ponte da Paz e da Cultura.",
  },
  {
    referencia: `Rodríguez Osorio, C. M.; Arbeláez Sierra, L. F. La publicidad de lo público. ${MEDELLIN_URBAM_2010}`,
    uso: "a rua 107, no bairro Andalucía, como passeio urbano sob o Metrocable.",
  },
  {
    referencia:
      "Centro de Estudos das Cidades – Laboratório Arq.Futuro do Insper. Guia prático de Urbanismo Social, 2ª edição, 2026.",
    uso: "capítulo 3: TerPaz e Usinas da Paz, Compaz, Utopías, Campana-Altamira e o plano de integração de Buenos Aires.",
  },
  {
    referencia: "DANE. Projeções de população municipal, 2024.",
    uso: "população de Medellín (2.524.747 habitantes).",
  },
  {
    referencia:
      "urbam EAFIT. Sistematización del urbanismo social en Medellín, 2013.",
    uso: "definição dos PUIs e seus três componentes: físico, social e institucional.",
    link: "https://www.eafit.edu.co/centros/urbam/articulos-publicaciones/Documents/urbam%20EAFIT%202013%20Sistematizacion_Urbanismo_Social_Espa%C3%B1ol_.pdf",
  },
  {
    referencia: "Metro de Medellín. Historia.",
    uso: "inauguração do metrô (30/11/1995) e das linhas K (07/08/2004) e J (03/03/2008) do Metrocable.",
    link: "https://www.metrodemedellin.gov.co/en/who-we-are/history",
  },
  {
    referencia: "Wikipedia. Medellín Metro; Metrocable (Medellín).",
    uso: "as 27 estações do metrô; extensão e estações da linha K; as seis linhas do Metrocable.",
    link: "https://en.wikipedia.org/wiki/Medell%C3%ADn_Metro",
  },
  {
    referencia: "Wikipedia. Metroplús; Línea T (Tranvía de Medellín).",
    uso: "linhas 1 e 2 do Metroplús e o bonde de Ayacucho na rede integrada de transporte.",
    link: "https://es.wikipedia.org/wiki/Metropl%C3%BAs",
  },
  {
    referencia:
      "Dávila, J. D. Medellín's Low-Carbon Metrocables. ReVista, Harvard University, 2021.",
    uso: "tempo de subida antes e depois da linha K.",
    link: "https://revista.drclas.harvard.edu/medellins-low-carbon-metrocables",
  },
  {
    referencia:
      "Alcaldía de Medellín. Medellín asciende con las historias que dan vida a la comuna 13.",
    uso: "escadas rolantes da Comuna 13: inauguração em 2011, mais de 12 mil usuários, mais de 350 degraus.",
    link: "https://www.medellin.gov.co/es/sala-de-prensa/noticias/medellin-asciende-con-las-historias-que-dan-vida-a-la-comuna-13/",
  },
  {
    referencia:
      "Publimetro. JEP confirmó hallazgo de 'estructuras óseas' en La Escombrera…, 19/12/2024.",
    uso: "restos de possíveis vítimas de desaparecimento forçado encontrados em La Escombrera (legenda da foto).",
    link: "https://www.publimetro.co/medellin/2024/12/19/jep-confirmo-hallazgo-de-estructuras-oseas-en-la-escombrera-de-la-comuna-13-en-medellin/",
  },
  {
    referencia:
      "El Tiempo. Parques biblioteca celebran una década, 30/12/2016.",
    uso: "abertura dos cinco parques biblioteca, entre dezembro de 2006 e 2007.",
    link: "https://www.eltiempo.com/archivo/documento/CMS-16783323",
  },
  {
    referencia:
      "El Espectador. Tras 11 años cerrada, la antigua Biblioteca España reabre…, 2026.",
    uso: "inauguração da Biblioteca España em março de 2007.",
    link: "https://www.elespectador.com/colombia/medellin/tras-11-anos-cerrada-la-antigua-biblioteca-espana-reabre-sus-puertas-en-medellin/",
  },
  {
    referencia:
      "El Colombiano. Medellín completa 10 días sin homicidios…, 04/06/2026.",
    uso: "19 dias seguidos sem homicídios em fevereiro de 2026, segundo o SISC.",
    link: "https://www.elcolombiano.com/medellin/10-dias-sin-homicidios-medellin-2026-NP37380951",
  },
  {
    referencia: "Citi. Announcing this year's City of the Year, 2013.",
    uso: "prêmio de cidade mais inovadora e finalistas Nova York e Tel Aviv.",
    link: "https://www.citigroup.com/global/news/perspective/2013/announcing-this-years-city-of-the-year",
  },
  {
    referencia:
      "El Colombiano. Medellín recibe por cuarta vez el reconocimiento de Ciudad Árbol del Mundo, 29/04/2026.",
    uso: "quatro títulos de Cidade Árvore do Mundo (Tree Cities of the World).",
    link: "https://www.elcolombiano.com/medio-ambiente/medellin-reconocimiento-ciudad-arbol-del-mundo-2025-OG35998125",
  },
  {
    referencia:
      "Centro de Estudos das Cidades – Laboratório Arq.Futuro do Insper. Guia prático de Urbanismo Social: estratégias e metodologias para a implementação de projetos, edição revisada.",
    uso: "conceito e princípios do urbanismo social.",
  },
];

const TEXTOS_EN: Fonte[] = TEXTOS_PT.map((f) => ({
  ...f,
  uso: f.uso, // bibliographic "uso" kept; section chrome is translated
}));

// Prefer explicit EN usos for the main entries used in UI
TEXTOS_EN[0] = {
  ...TEXTOS_PT[0],
  uso: "the seven PUIs from 2004 to 2011; Medellín as the world's most violent city in the 1980s–90s; 1991 homicides; militias, paramilitaries and invisible borders; Fajardo's slogans; street 107 and northeastern PUI bridges; library-park competitions.",
};
TEXTOS_EN[1] = {
  ...TEXTOS_PT[1],
  uso: "what social urbanism is: urban, environmental and social dimensions and four lines of action; intersectorality.",
};
TEXTOS_EN[4] = {
  ...TEXTOS_PT[4],
  uso: "chapter 3: TerPaz and Peace Plants, Compaz, Utopías, Campana-Altamira and Buenos Aires's integration plan.",
};
TEXTOS_EN[18] = {
  ...TEXTOS_PT[18],
  uso: "concept and principles of social urbanism.",
};

function Lista({ itens, rotulo }: { itens: Fonte[]; rotulo: string }) {
  return (
    <ol className="fontes__lista">
      {itens.map((f) => (
        <li key={`${f.referencia}-${f.uso}`}>
          {f.link ? (
            <a href={f.link} target="_blank" rel="noopener noreferrer">
              {f.referencia}
            </a>
          ) : (
            f.referencia
          )}{" "}
          <span className="fontes__uso">
            {rotulo}: {f.uso}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Fontes() {
  const copy = useStoryCopy<UrbanismoSocialCopy>();
  const isEn = useLocale() === "en";
  const grafico = isEn ? GRAFICO_EN : GRAFICO_PT;
  const textos = isEn ? TEXTOS_EN : TEXTOS_PT;

  const fotos: Fonte[] = [
    ...CHAPTERS.flatMap((c) => {
      if (!c.photo) return [];
      const chapterCopy = copy.chapters[c.id as keyof typeof copy.chapters] as
        | { photo?: { alt: string; credit: string } }
        | undefined;
      const credit = chapterCopy?.photo?.credit ?? c.photo.credit;
      const alt = chapterCopy?.photo?.alt ?? c.photo.alt;
      return [{ referencia: `${credit}.`, uso: `${alt}.` }];
    }),
    ...copy.exemplos.items.map((e, i) => ({
      referencia: `${EXEMPLO_FOTOS[i].credit}.`,
      uso: `${e.foto.alt}.`,
    })),
  ];

  return (
    <section className="fontes">
      <div className="fontes__coluna">
        <h2>{copy.fontes.title}</h2>

        <h3>{copy.fontes.chartTitle}</h3>
        <Lista itens={grafico} rotulo={copy.fontes.usedFor} />

        <h3>{copy.fontes.textsTitle}</h3>
        <Lista itens={textos} rotulo={copy.fontes.usedFor} />

        <h3>{copy.fontes.photosTitle}</h3>
        <Lista itens={fotos} rotulo={copy.fontes.imageLabel} />
      </div>
    </section>
  );
}
