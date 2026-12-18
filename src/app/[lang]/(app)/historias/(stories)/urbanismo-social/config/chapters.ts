import type { OverlayId } from "./basemap";
import type { PlaceId } from "./places";

/**
 * Roteiro da narrativa: cada capítulo é uma posição de câmera, o cartão que
 * aparece quando o leitor chega nele e o que o mapa destaca naquele momento.
 *
 * Os enquadramentos partem do bounding box real dos limites do OSM (município:
 * 6.163–6.376 N, 75.719–75.474 O · perímetro urbano: 6.175–6.313 N,
 * 75.639–75.522 O) e das coordenadas em places.ts.
 *
 * Referência da câmera: `bearing` é para onde ela olha (0 = norte, 90 = leste).
 * O eixo do vale corre de sul a norte com uns 18° de desvio para leste — é o
 * bearing que "olha vale acima".
 */
export type Camera = {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
};

export type Photo = {
  /** Caminho absoluto em public/ (ex.: '/historias/urbanismo-social/fotos/metrocable.jpg'). */
  src: string;
  alt: string;
  /** Autor e licença. As licenças Creative Commons exigem o crédito visível: ele aparece na lista de Fontes, no fim da página. */
  credit: string;
  /** Foto abaixo do texto, na largura do cartão, em vez de ao lado dele. */
  abaixo?: boolean;
  /** Legenda sob a foto. Fatos citados aqui também precisam de fonte em Fontes.tsx. */
  legenda?: string;
};

export type Chapter = Camera & {
  id: string;
  /** Não aparece no cartão: é o nome do capítulo para quem edita o roteiro. */
  title: string;
  /**
   * Todo número ou data do texto precisa ter a fonte listada em Fontes.tsx.
   * Trechos entre **asteriscos duplos** aparecem em negrito.
   */
  body: string;
  /** Gráfico mostrado no cartão, abaixo do texto. */
  chart?: "homicidios";
  /** Foto ao lado do texto (em cima, no celular), com o crédito da licença. */
  photo?: Photo;
  /**
   * Tela dividida: o mapa se recolhe numa caixa na metade esquerda, e a
   * metade direita recebe o espaço de imagem e o cartão (ver .step--split).
   * A câmera enquadra a cena no centro da caixa.
   */
  split?: boolean;
  /**
   * Figura no painel da direita da tela dividida (src/figuras). No computador
   * ela substitui a foto do cartão; no celular, sem painel, a foto continua.
   */
  figura?: "metrocable" | "ponte" | "biblioteca" | "escadas" | "parques";
  /**
   * Texto do espaço reservado no painel da direita, enquanto a imagem do
   * capítulo não chega (tela dividida sem `figura`).
   */
  espacoReservado?: string;
  /** Passo só de mapa, sem cartão (ex.: a vista do continente). */
  semCartao?: boolean;
  /** Mantém a câmera exatamente como na capa (sem enquadramento do cartão). */
  comoCapa?: boolean;
  /** Põe a cena no centro exato da tela, em vez de acima do cartão. */
  centralizado?: boolean;
  /**
   * Recuo extra de zoom só no celular (negativo afasta). Soma ao offset do
   * enquadramento — para quando rótulos largos não cabem na largura.
   */
  zoomOffsetMobile?: number;
  /**
   * Ajuste de pitch só no celular (negativo = mais de cima). Soma ao pitch
   * do capítulo — útil quando a inclinação empilha rótulos.
   */
  pitchOffsetMobile?: number;
  /**
   * Desloca o centro só no celular (graus). Positivo = leste, o que empurra
   * a cena para a esquerda na tela — útil quando um rótulo corta na borda.
   */
  longitudeOffsetMobile?: number;
  /** Mapa em preto e branco durante o capítulo (a capa sempre é). */
  mono?: boolean;
  /** Linhas acesas no mapa durante o capítulo. */
  overlays?: OverlayId[];
  /** Lugares rotulados no mapa durante o capítulo. */
  places?: PlaceId[];
  /**
   * Callouts só neste capítulo (celular). Sobrescreve o `callout` do lugar —
   * útil quando o mesmo ponto precisa de offsets diferentes em cenas distintas.
   */
  calloutsMobile?: Partial<Record<PlaceId, { x: number; y: number }>>;
  /** Usa os rótulos curtos dos lugares — para quando muitos dividem a tela. */
  shortLabels?: boolean;
};

/** Onde a câmera descansa na capa, antes de a narrativa começar. */
export const COVER_CAMERA: Camera = {
  longitude: -75.6,
  latitude: 6.228,
  zoom: 10.6,
  pitch: 66,
  bearing: 4,
};

const TODAS_AS_LINHAS: OverlayId[] = [
  "metroplus",
  "tranvia",
  "metro-a",
  "metro-b",
  "metrocable-k",
  "metrocable-j",
  "metrocable-outras",
];

export const CHAPTERS: Chapter[] = [
  /* ------------------------------------------------------- abertura ---- */
  {
    // Situa a cidade antes da história: a América do Sul de cima, com a
    // Colômbia destacada como o município no capítulo "fronteiras" (véu
    // branco e contorno) e Medellín como ponto. Sem cartão: só o mapa.
    id: "continente",
    title: "Medellín no continente",
    body: "",
    semCartao: true,
    // Perto da Colômbia, com as fronteiras dos vizinhos legíveis: o recorte
    // vai do Caribe até, no máximo, a Bolívia (em telas altas). No celular
    // (zoom −0,8) a Colômbia inteira cabe na largura.
    longitude: -71,
    latitude: -1,
    zoom: 4.4,
    pitch: 0,
    bearing: 0,
    centralizado: true,
    overlays: [
      "fronteiras-continente",
      "colombia-preenchimento",
      "limite-colombia",
    ],
    places: [
      "colombia",
      "medellinPonto",
      "panama",
      "venezuela",
      "equador",
      "peru",
      "brasil",
      "bolivia",
    ],
    mono: true,
  },
  /* ------------------------------------------------------- violência ---- */
  {
    id: "violencia",
    title: "A cidade mais violenta do mundo",
    body: "Nos anos 1980 e 1990, Medellín foi a cidade mais violenta do mundo. Em 1991, registrou 6.347 homicídios, **uma taxa de 381 por 100 mil habitantes**, cerca de 20 vezes a taxa do Brasil no mesmo período. A cidade era a base do conhecido cartel de Pablo Escobar.",
    // Ainda parada na câmera da capa; o zoom começa no cartão seguinte.
    ...COVER_CAMERA,
    comoCapa: true,
    places: ["centro"],
    chart: "homicidios",
    mono: true,
  },
  {
    id: "fronteiras",
    title: "Uma guerra dentro dos bairros",
    body: "O narcotráfico não estava sozinho. Milícias ligadas às guerrilhas, grupos paramilitares e dezenas de gangues disputavam o controle dos bairros mais pobres, nas encostas, e dividiam a cidade com **fronteiras invisíveis** que os moradores não podiam cruzar.",
    // Enquadra o município inteiro, com o limite aceso, antes de a câmera descer
    // para as comunas (município: 6.163–6.376 N, 75.719–75.474 O).
    longitude: -75.596,
    latitude: 6.27,
    zoom: 11.3,
    pitch: 35,
    bearing: 0,
    overlays: ["municipio-preenchimento", "limite-municipio"],
    places: ["medellin"],
    centralizado: true,
    photo: {
      src: "/historias/urbanismo-social/fotos/escombrera-comuna-13.jpg",
      alt: "Casas de tijolo da Comuna 13 na encosta e, ao fundo, a mancha clara de La Escombrera",
      credit: "José Luiz, CC BY-SA 4.0, via Wikimedia Commons",
      abaixo: true,
      legenda:
        "Comuna 13 e, ao fundo, La Escombrera: no depósito de entulho, a Justiça Especial para a Paz (JEP) encontrou em 2024 os primeiros restos de possíveis vítimas de desaparecimento forçado.",
    },
    mono: true,
  },

  {
    // O antecedente dos anos 1990, ainda em preto e branco: a cor só volta na
    // virada de 2004. Olha para leste, para as encostas onde o programa atuou
    // (partes altas das comunas do norte, nordeste e centro-oeste).
    id: "primed",
    title: "Antes de 2004: o PRIMED",
    body: "As primeiras respostas vieram ainda nos anos 1990. Em 1993, Medellín lançou o **PRIMED**, um programa de melhoria de bairros informais feito em parceria com o governo colombiano, a cooperação alemã e o PNUD, das Nações Unidas. Em oito áreas no alto das encostas, levou infraestrutura, reformou moradias, regularizou terrenos e reduziu o risco de deslizamentos, com a participação dos moradores. Encerrado em 2000, depois de sete anos, ele **abriu o caminho** para o urbanismo social.",
    longitude: -75.565,
    latitude: 6.272,
    zoom: 12.7,
    pitch: 60,
    bearing: 55,
    mono: true,
  },

  /* ------------------------------------------------- urbanismo social ---- */
  {
    id: "urbanismo-social",
    title: "A virada: urbanismo social",
    body: 'Essa experiência ganhou outra escala em janeiro de 2004, quando Sergio Fajardo assumiu a prefeitura com dois lemas: "Medellín, la más educada" e "Lo más bello para los más pobres". A estratégia, que ficaria conhecida como **urbanismo social**, era levar às áreas mais pobres e violentas **os melhores projetos da cidade**: transporte, praças, escolas e bibliotecas, desenhados junto com os moradores.',
    longitude: -75.5555,
    latitude: 6.2805,
    zoom: 13.4,
    pitch: 66,
    bearing: 42,
  },
  {
    id: "o-que-e",
    title: "O que é urbanismo social",
    body: "Mas o que é **urbanismo social**? É uma ferramenta para transformar a vida de quem mora nos bairros mais desiguais e violentos da cidade. O ponto de partida é compreender esses territórios em suas dimensões urbana, ambiental e social. A partir daí, a atuação acontece em quatro frentes ao mesmo tempo: a **transformação física** do espaço, a intervenção social, a gestão institucional e a gestão comunitária. No próximo capítulo, vamos entender melhor esses princípios.",
    // Segue em frente a partir do cartão anterior: ~1 km vale acima, na mesma
    // direção (nordeste), e um pouco mais perto.
    longitude: -75.5495,
    latitude: 6.2872,
    zoom: 13.8,
    pitch: 66,
    bearing: 45,
  },
  {
    id: "metro",
    title: "O metrô como espinha dorsal",
    body: "Na prática, a transformação partiu de um eixo que já existia: o **metrô**, em amarelo, inaugurado em 1995 e até hoje o único da Colômbia. Suas 27 estações ficam no fundo do vale, ao longo do rio, mas **os bairros mais pobres estavam lá em cima**, nas encostas. O desafio era **conectar essas comunidades à cidade**. Hoje, o metrô é a espinha de uma rede integrada, com seis linhas de teleférico (o Metrocable, em rosa), os ônibus do Metroplús, em verde-azulado, e o bonde de Ayacucho, em verde.",
    longitude: -75.578,
    latitude: 6.255,
    zoom: 11.8,
    pitch: 50,
    bearing: 18,
    overlays: [
      "metroplus",
      "tranvia",
      "metro-a",
      "metro-b",
      "metrocable-k",
      "metrocable-j",
      "metrocable-outras",
      "estacoes-metro",
    ],
  },
  {
    id: "pui",
    title: "Projetos Urbanos Integrais",
    body: "Para levar essa conexão até as encostas, a prefeitura criou os **Projetos Urbanos Integrais**, os PUIs. Em vez de obras isoladas, cada PUI concentrava num mesmo território e ao mesmo tempo obras, programas sociais e a coordenação entre as secretarias, sempre em bairros de origem informal marcados pela desigualdade e pela violência. Entre 2004 e 2011, Medellín desenhou e implementou **sete PUIs**. A seguir, conheça alguns dos projetos que mais se destacaram.",
    // A cidade inteira, de cima, para os sete PUIs caberem.
    longitude: -75.587,
    latitude: 6.279,
    zoom: 12.6,
    pitch: 40,
    bearing: 0,
    centralizado: true,
    // No celular: afasta, achata a vista; callouts + rótulos curtos ficam
    // só no MapCanvas quando a tela é estreita.
    zoomOffsetMobile: -1.5,
    pitchOffsetMobile: -20,
    places: [
      "puiNororiental",
      "puiMoravia",
      "puiComuna13",
      "puiNoroccidental",
      "puiCentroriental",
      "puiIguana",
    ],
  },
  {
    id: "metrocable",
    title: "Um teleférico como transporte público",
    body: "Em agosto de 2004, entrou em operação a **linha K do Metrocable**, em rosa: um teleférico usado como transporte público, integrado ao metrô. São cerca de 2 km de cabo e quatro estações, de Acevedo, no metrô, a Santo Domingo Savio, no alto da encosta. Uma subida que levava 45 minutos a pé por ladeiras íngremes **passou a levar uns 10 minutos pelo ar**.",
    // A linha K corre a 113° (de Acevedo para Santo Domingo); olhando a 23°,
    // perpendicular a ela, o cabo atravessa a caixa do mapa de lado a lado —
    // Acevedo à esquerda, Santo Domingo à direita, no alto. Na tela dividida
    // o cartão fica fora do mapa, então o centro é o meio da linha.
    // A caixa tem metade da largura da tela: um pouco mais longe, para as duas
    // estações e seus rótulos caberem inteiros dentro dela.
    longitude: -75.55,
    latitude: 6.2967,
    zoom: 14.2,
    pitch: 60,
    bearing: 23,
    // No celular a linha K (~2 km) e as duas estações não cabiam: Acevedo
    // aparecia sozinha e Santo Domingo saía da tela. O offset de longitude
    // puxa o Savio para dentro da margem direita.
    zoomOffsetMobile: -0.9,
    pitchOffsetMobile: -20,
    longitudeOffsetMobile: 0.0025,
    overlays: ["metro-a", "metrocable-k"],
    places: ["acevedo", "santoDomingo"],
    split: true,
    figura: "metrocable",
    photo: {
      src: "/historias/urbanismo-social/fotos/metrocable.jpg",
      alt: "Cabine do Metrocable passando sobre as casas de tijolo da encosta",
      credit: "Jorge Láscar, CC BY 2.0, via Wikimedia Commons",
    },
  },
  {
    // A escala menor do PUI: um calçadão sob o cabo da linha K. O 3D do
    // painel da direita ainda não chegou (espaço reservado).
    // A rua corre a ~122° (de Acevedo para Andalucía); olhando a 32°,
    // perpendicular a ela, o trecho atravessa a caixa do mapa de lado a lado.
    id: "rua-107",
    title: "Uma rua sob o cabo",
    body: "Nem toda obra do PUI era monumental. No bairro Andalucía, a **rua 107**, que corre logo abaixo do cabo da linha K, virou um **calçadão**, em laranja no mapa: um passeio com prioridade para o pedestre, que leva os moradores até a estação. Intervenções pequenas como essa costuraram o cotidiano entre as casas e os grandes projetos.",
    longitude: -75.5553,
    latitude: 6.2984,
    zoom: 15.3,
    pitch: 60,
    bearing: 32,
    // No celular os dois balões ("Estação Acevedo" / "Estação Andalucía")
    // estouravam as bordas com o zoom da tela dividida.
    zoomOffsetMobile: -1.2,
    pitchOffsetMobile: -15,
    overlays: ["rua-107", "metrocable-k"],
    places: ["acevedo", "estacaoAndalucia"],
    split: true,
    espacoReservado: "Espaço para o 3D do calçadão",
  },
  {
    id: "espacos-publicos",
    title: "Pontes entre bairros",
    body: "Os córregos que descem a encosta também eram fronteiras. Sobre La Herrera e Juan Bobo, o PUI construiu passarelas para pedestres, como a **Ponte da Paz e da Cultura**, que passou a unir La Francia e Andalucía, bairros antes separados pela violência.",
    longitude: -75.5523,
    latitude: 6.2965,
    zoom: 15.4,
    pitch: 64,
    bearing: 120,
    overlays: ["metrocable-k"],
    places: ["andalucia"],
    split: true,
    figura: "ponte",
  },
  {
    id: "biblioteca-espana",
    title: "Uma biblioteca no alto do morro",
    body: "No fim da linha K, a cidade inaugurou em março de 2007 o **Parque Biblioteca España**, projeto de Giancarlo Mazzanti. Os três volumes escuros, como rochas encravadas na encosta, são vistos de boa parte do vale.",
    longitude: -75.5441,
    latitude: 6.2947,
    zoom: 15.6,
    pitch: 66,
    bearing: 75,
    overlays: ["metrocable-k"],
    places: ["bibEspana"],
    split: true,
    figura: "biblioteca",
    photo: {
      src: "/historias/urbanismo-social/fotos/biblioteca-espana.jpg",
      alt: "Os três volumes escuros do Parque Biblioteca España na encosta de Santo Domingo",
      credit: "Gacha187, CC BY-SA 3.0, via Wikimedia Commons",
    },
  },
  {
    id: "comuna-13",
    title: "Comuna 13: escadas rolantes",
    body: "Do outro lado do vale, a Comuna 13, uma das mais atingidas pela violência, também ganhou seu próprio PUI. Em 2008, chegou a linha J do Metrocable; em 2011, **escadas rolantes a céu aberto**, usadas por mais de 12 mil moradores, substituíram uma subida de mais de 350 degraus.",
    // Olhando quase para o norte: a linha J sobe a caixa a partir de San
    // Javier e as escadas ficam na encosta à esquerda. Na tela dividida o
    // cartão fica fora do mapa, então o centro é o meio entre as escadas e a
    // biblioteca.
    longitude: -75.6175,
    latitude: 6.2525,
    zoom: 14,
    pitch: 62,
    bearing: 340,
    // No celular o pitch alto escondia as escadas no relevo e apertava os
    // dois rótulos na faixa livre acima do cartão.
    zoomOffsetMobile: -1.0,
    pitchOffsetMobile: -25,
    overlays: ["metro-b", "metrocable-j"],
    places: ["escadas", "bibSanJavier"],
    split: true,
    figura: "escadas",
    photo: {
      src: "/historias/urbanismo-social/fotos/escadas-comuna-13.jpg",
      alt: "Escada rolante coberta subindo a encosta da Comuna 13",
      credit: "Juan Gómez, CC BY 2.0, via Wikimedia Commons",
    },
  },
  {
    id: "bibliotecas",
    title: "Uma rede de parques biblioteca",
    body: "Entre o fim de 2006 e 2007, Medellín abriu **cinco parques biblioteca**, todos em bairros periféricos: San Javier, La Ladera (León de Greiff), La Quintana, Belén e España. Os projetos saíram de concursos nacionais de arquitetura, e cada edifício virou o equipamento público mais importante do seu bairro.",
    // Na tela dividida o cartão fica fora do mapa: o centro é o meio das cinco
    // bibliotecas, e a pouca inclinação faz os ~8 km entre elas (de norte a sul
    // e de leste a oeste) caberem na caixa da metade esquerda.
    longitude: -75.579,
    latitude: 6.2595,
    zoom: 12.6,
    pitch: 30,
    bearing: 0,
    // No celular as cinco bibliotecas estouravam as bordas; o zoom afasta e
    // os callouts espalham os balões para fora (não para o centro).
    zoomOffsetMobile: -1.2,
    calloutsMobile: {
      bibEspana: { x: 20, y: -52 },
      bibSanJavier: { x: -36, y: -44 },
      bibLeonDeGreiff: { x: 48, y: 36 },
      bibLaQuintana: { x: 0, y: -52 },
      bibBelen: { x: 8, y: 44 },
    },
    places: [
      "bibEspana",
      "bibSanJavier",
      "bibLeonDeGreiff",
      "bibLaQuintana",
      "bibBelen",
    ],
    shortLabels: true,
    split: true,
    figura: "parques",
  },
  {
    id: "resultado",
    title: "Do medo à inovação",
    body: "Em 2013, Medellín foi eleita a **cidade mais inovadora do mundo** no concurso City of the Year, do Wall Street Journal e do Citi com o Urban Land Institute, à frente de Nova York e Tel Aviv. Desde então, já recebeu quatro títulos de **Cidade Árvore do Mundo** (Tree Cities of the World), da FAO e da Arbor Day Foundation. Em 2025, a taxa de homicídios foi de 13,4 por 100 mil habitantes, **quase 30 vezes menor que a de 1991**. Em 2026, Medellín chegou a ficar 19 dias seguidos sem nenhum assassinato, em fevereiro, e a projeção para o ano, de cerca de 9 por 100 mil, é a mais baixa da sua história moderna. A transformação não resolveu tudo, mas mudou a forma de pensar a cidade informal.",
    longitude: -75.575,
    latitude: 6.26,
    zoom: 12,
    pitch: 55,
    bearing: 20,
    overlays: TODAS_AS_LINHAS,
  },
  {
    // Fecha o capítulo de Medellín: o PUI Nororiental inteiro no mapa e, no
    // painel da direita, a planta do projeto (espaço reservado até a imagem
    // chegar).
    id: "projeto-integral",
    title: "Um projeto integral",
    body: "Nada disso funcionou como intervenção isolada. Só no PUI Nororiental, em quatro anos, a prefeitura investiu 144 bilhões de pesos em 125 mil m² de construções: 18 parques, ruas, a biblioteca, um colégio, uma unidade esportiva e um centro de apoio a pequenos negócios, erguidos por mais de 2.300 moradores contratados. Os programas sociais coordenados no território somaram outros 650 bilhões, **80% do investimento**. Grandes e pequenas obras, junto com as ações sociais, formavam **um único projeto integral**.",
    // Centro do retângulo das comunas 1 e 2 (medellin-pui.json).
    longitude: -75.5494,
    latitude: 6.2975,
    zoom: 13.7,
    pitch: 40,
    bearing: 20,
    overlays: ["pui-preenchimento", "pui-limite", "rua-107", "metrocable-k"],
    places: ["bibEspana", "estacaoAndalucia"],
    split: true,
    espacoReservado: "Espaço para a planta do projeto",
  },
];
