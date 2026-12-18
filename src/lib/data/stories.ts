import {
  HABITACAO_STORY_PATH,
  isHabitacaoStoryEnabled,
  isUrbanismoSocialStoryEnabled,
  URBANISMO_SOCIAL_STORY_PATH,
} from "@/lib/features";

export interface Story {
  id: string;
  title: string;
  description: string;
  /** Ano mostrado sob o título no carrossel da home. */
  year: string;
  image: string;
  images: string[]; // Array de imagens para animação no hover
  href?: string;
}

/** Rotas publicadas em /historias. A navegação do índice só aceita estes caminhos. */
export type StoryHref =
  | "/historias/urbanismo-social"
  | "/historias/habitacao"
  | "/historias/faixa-azul"
  | "/historias/ilhas-de-calor"
  | "/historias/desigualdades-em-saude-sp"
  | "/historias/adensamento";

export interface StoryListing {
  id: string;
  /** Título curto, a pergunta que a história responde. */
  title: string;
  /** Sequência exibida no card do índice. Paths locais em /public. */
  images: readonly string[];
  href: StoryHref;
  location: string;
  /** Período coberto pelos dados, mostrado no índice. */
  period: string;
}

/** Capa, depois a sequência usada na galeria e no hover. */
const urbanismoSocialMedia = [
  "/assets/medellin/01-capa.mp4",
  "/assets/medellin/02.webp",
  "/assets/medellin/03.webp",
  "/assets/medellin/04.webp",
] as const;

const habitacaoMedia = [
  "/assets/viz5/01-capa.mp4",
  "/assets/viz5/02.mp4",
  "/assets/viz5/03.mp4",
  "/assets/viz5/04.mp4",
] as const;

const faixaAzulMedia = [
  "/assets/viz4/01-capa.webp",
  "/assets/viz4/02.mp4",
  "/assets/viz4/03.webp",
  "/assets/viz4/04.webp",
] as const;

const ilhasMedia = [
  "/assets/viz3/01-capa.webp",
  "/assets/viz3/02.webp",
  "/assets/viz3/03.webp",
  "/assets/viz3/04.webp",
] as const;

const saudeMedia = [
  "/assets/viz2/01-capa.webp",
  "/assets/viz2/02.webp",
  "/assets/viz2/03.webp",
  "/assets/viz2/04.webp",
] as const;

const adensamentoMedia = [
  "/assets/viz1/01-capa.webp",
  "/assets/viz1/03.webp",
  "/assets/viz1/02.webp",
  "/assets/viz1/04.webp",
] as const;

/** Still de Open Graph. A capa da habitação é vídeo. */
export const HABITACAO_OG_IMAGE = "/assets/viz5/habitacao.png";

export function storySocialImage(images: readonly string[]) {
  return (
    images.find((src) => !src.toLowerCase().endsWith(".mp4")) ??
    HABITACAO_OG_IMAGE
  );
}

/**
 * Ordem compartilhada pela home e por /historias: a mesma do índice do Caio,
 * da mais recente para a mais antiga.
 */
const STORY_LISTINGS: readonly StoryListing[] = [
  {
    id: "6",
    title: "Urbanismo social: dez princípios para transformar territórios",
    images: urbanismoSocialMedia,
    href: "/historias/urbanismo-social",
    location: "Medellín",
    period: "2026",
  },
  {
    id: "5",
    title:
      "Levar transporte até a periferia, ou deixar mais gente morar no centro?",
    images: habitacaoMedia,
    href: "/historias/habitacao",
    location: "São Paulo",
    period: "2026",
  },
  {
    id: "4",
    title: "A Faixa Azul tornou o trânsito mais seguro?",
    images: faixaAzulMedia,
    href: "/historias/faixa-azul",
    location: "São Paulo",
    period: "2026",
  },
  {
    id: "3",
    title: "Ilhas de calor e qualidade do ar na Maré",
    images: ilhasMedia,
    href: "/historias/ilhas-de-calor",
    location: "Rio de Janeiro",
    period: "2025",
  },
  {
    id: "2",
    title: "Retrato das desigualdades em saúde",
    images: saudeMedia,
    href: "/historias/desigualdades-em-saude-sp",
    location: "São Paulo",
    period: "2025",
  },
  {
    id: "1",
    title: "Verticalização gera adensamento populacional?",
    images: adensamentoMedia,
    href: "/historias/adensamento",
    location: "São Paulo",
    period: "2024",
  },
];

export function getStoryListings(): readonly StoryListing[] {
  return STORY_LISTINGS.filter((story) => {
    if (story.href === HABITACAO_STORY_PATH) return isHabitacaoStoryEnabled();
    if (story.href === URBANISMO_SOCIAL_STORY_PATH)
      return isUrbanismoSocialStoryEnabled();
    return true;
  });
}

export function isInternalStoryHref(href: string): href is StoryHref {
  return getStoryListings().some((story) => story.href === href);
}

export function storySlug(href: string) {
  const segment = href.split("/").filter(Boolean).pop();
  return segment ?? "";
}

export function narrativePath(href: StoryHref) {
  return `${href}/narrativa` as const;
}

export function getStoriesForHome(): Story[] {
  return [
    {
      id: "6",
      title: "Urbanismo social: dez princípios para transformar territórios",
      description:
        "Scrollytelling sobre a transformação urbana de Medellín e os dez princípios do urbanismo social",
      year: "2026",
      image: urbanismoSocialMedia[0],
      images: [...urbanismoSocialMedia],
      href: "/historias/urbanismo-social",
    },
    {
      id: "5",
      title:
        "Levar transporte até a periferia, ou deixar mais gente morar no centro? O que é melhor pra cidade?",
      description:
        "Levar transporte até a periferia, ou deixar mais gente morar no centro? O que é melhor pra cidade?",
      year: "2026",
      image: habitacaoMedia[0],
      images: [...habitacaoMedia],
      href: "/historias/habitacao",
    },
    {
      id: "4",
      title:
        "A Faixa Azul tornou o trânsito mais seguro? Avaliação do impacto das faixas preferenciais para motociclistas nos sinistros em São Paulo",
      description:
        "Avaliação do impacto das faixas preferenciais para motociclistas nos sinistros de trânsito em São Paulo",
      year: "2026",
      image: faixaAzulMedia[0],
      images: [...faixaAzulMedia],
      href: "/historias/faixa-azul",
    },
    {
      id: "3",
      title: "Diagnóstico sobre ilhas de calor e qualidade do ar na Maré",
      description:
        "Estudo mapeia ilhas de calor e poluição na Maré, revelando impactos diretos na saúde dos moradores",
      year: "2025",
      image: ilhasMedia[0],
      images: [...ilhasMedia],
      href: "/historias/ilhas-de-calor",
    },
    {
      id: "2",
      title:
        "Retrato das Desigualdades em Saúde: Riscos de Mortalidade e Determinantes Socioeconômicos no Município de São Paulo",
      description:
        "Mapeamento das desigualdades em saúde em São Paulo: identificando áreas de risco para mortalidade materna, doenças cardiovasculares e diabetes",
      year: "2025",
      image: saudeMedia[0],
      images: [...saudeMedia],
      href: "/historias/desigualdades-em-saude-sp",
    },
    {
      id: "1",
      title:
        "Verticalização gera adensamento populacional? Como o Plano Diretor pode estimular uma cidade mais compacta",
      description:
        "Como os instrumentos de planejamento urbano buscam equilibrar adensamento, mobilidade e qualidade de vida",
      year: "2025",
      image: adensamentoMedia[0],
      images: [...adensamentoMedia],
      href: "/historias/adensamento",
    },
  ].filter((story) => {
    if (story.href === HABITACAO_STORY_PATH) return isHabitacaoStoryEnabled();
    if (story.href === URBANISMO_SOCIAL_STORY_PATH)
      return isUrbanismoSocialStoryEnabled();
    return true;
  });
}
