import type { LineLayerSpecification, StyleSpecification } from "maplibre-gl";

/**
 * Fontes usadas no mapa. Todas são abertas e não exigem API key, o que mantém
 * o projeto rodando sem segredos versionados.
 *
 * Regra que vale para todas: o navegador precisa de CORS liberado. Um tile que
 * responde 200 no curl mas não manda Access-Control-Allow-Origin quebra de um
 * jeito silencioso e confuso — o mapa desenha, mas sem relevo nenhum.
 */
export const TILES = {
  /** Mosaico de satélite/aéreo: é a "foto" drapejada no relevo. */
  imagery:
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",

  /**
   * Modelo digital de elevação do Mapterhorn (Copernicus DEM GLO-30 fora da
   * Suíça), codificação terrarium, tiles de 512 px.
   *
   * Escolhido por eliminação — os dois motivos são silenciosos:
   * - Os tiles da AWS (s3.amazonaws.com/elevation-tiles-prod) NÃO enviam
   *   Access-Control-Allow-Origin: o navegador bloqueia a leitura dos pixels e
   *   o relevo simplesmente não existe — o mapa vira uma foto inclinada.
   * - A Stadia manda CORS, mas sem conta só responde a localhost: publicado
   *   num domínio real (a Vercel, por exemplo), todo tile volta 401.
   * O Mapterhorn é aberto, sem chave e com CORS liberado para qualquer origem.
   */
  dem: "https://tiles.mapterhorn.com/{z}/{x}/{y}.webp",
} as const;

/**
 * Sobre Medellín o Mapterhorn vai até o z12 (z13 já responde 404). Em tiles de
 * 512 px isso dá ~19 m por pixel — mais fino que os 30 m do dado de origem.
 * Acima disso o MapLibre reamostra.
 */
const DEM_MAXZOOM = 12;
const DEM_TILE_SIZE = 512;

/**
 * Camadas que os capítulos acendem e apagam, com a opacidade de quando estão
 * acesas. Todas começam em 0 e são acesas pela opacidade, e não por
 * `visibility`: assim a troca entre capítulos é um fade, não um corte seco.
 */
export const OVERLAYS = {
  "fronteiras-continente": 0.45,
  // Mais forte que o véu do município: na escala do continente o branco a 18% some.
  "colombia-preenchimento": 0.3,
  "limite-colombia": 0.9,
  "municipio-preenchimento": 0.18,
  "limite-municipio": 0.9,
  "perimetro-urbano": 0.85,
  "pui-preenchimento": 0.3,
  "pui-limite": 0.95,
  "metro-a": 0.95,
  "metro-b": 0.95,
  "metrocable-k": 1,
  "metrocable-j": 1,
  "metrocable-outras": 0.9,
  metroplus: 0.95,
  tranvia: 0.95,
  "rua-107": 1,
  "estacoes-metro": 1,
} as const;

export type OverlayId = keyof typeof OVERLAYS;

/** Cores das linhas de transporte — os cartões citam essas cores no texto. */
export const COR_METRO = "#ffc23d"; // amarelo
export const COR_METROCABLE = "#ff4f8b"; // rosa
export const COR_METROPLUS = "#3fd0c9"; // verde-azulado, como a marca do Metroplús
export const COR_TRANVIA = "#8fe36a"; // verde, como a linha T-A nos mapas do metrô
/** Calçadão da rua 107, sob a linha K (cartão da intervenção pequena). */
export const COR_PASEO = "#ff9f43"; // laranja
/** Área do PUI Nororiental (comunas 1 e 2). */
const COR_PUI = "#5ee0b8"; // verde-água

/** Duração do fade das camadas entre um capítulo e outro. */
const FADE = { duration: 900, delay: 0 };

export const TERRAIN_SOURCE = "dem";

/**
 * O MapLibre pede fontes distintas para relevo 3D e hillshade: o terreno
 * consome o DEM em uma resolução e o sombreamento em outra, e compartilhar o
 * cache degrada as duas. São os mesmos tiles, instâncias separadas.
 */
const HILLSHADE_SOURCE = "dem-hillshade";

/** Trilhos do metrô: largos, porque é o eixo que estrutura todo o resto. */
function linhaDeMetro(id: OverlayId, ref: string): LineLayerSpecification {
  return {
    id,
    type: "line",
    source: "transporte",
    filter: [
      "all",
      ["==", ["get", "kind"], "metro"],
      ["==", ["get", "ref"], ref],
    ],
    layout: { "line-join": "round", "line-cap": "round" },
    paint: {
      "line-color": COR_METRO,
      "line-width": [
        "interpolate",
        ["linear"],
        ["zoom"],
        10,
        2,
        13,
        3.6,
        16,
        6,
      ],
      "line-opacity": 0,
      "line-opacity-transition": FADE,
    },
  };
}

/** Cabos do Metrocable: tracejados, para ler como linha aérea e não como rua. */
function linhaDeMetrocable(
  id: OverlayId,
  refs: string[],
): LineLayerSpecification {
  return {
    id,
    type: "line",
    source: "transporte",
    filter: [
      "all",
      ["==", ["get", "kind"], "metrocable"],
      ["match", ["get", "ref"], refs, true, false],
    ],
    layout: { "line-join": "round", "line-cap": "butt" },
    paint: {
      "line-color": COR_METROCABLE,
      "line-width": [
        "interpolate",
        ["linear"],
        ["zoom"],
        10,
        1.8,
        13,
        3.2,
        16,
        5,
      ],
      "line-dasharray": [2, 0.8],
      "line-opacity": 0,
      "line-opacity-transition": FADE,
    },
  };
}

/**
 * Linhas de superfície (ônibus do Metroplús e o bonde): mais finas que o
 * metrô e contínuas, para não competir com o eixo principal.
 */
function linhaDeSuperficie(
  id: OverlayId,
  kind: string,
  cor: string,
): LineLayerSpecification {
  return {
    id,
    type: "line",
    source: "transporte",
    filter: ["==", ["get", "kind"], kind],
    layout: { "line-join": "round", "line-cap": "round" },
    paint: {
      "line-color": cor,
      "line-width": [
        "interpolate",
        ["linear"],
        ["zoom"],
        10,
        1.8,
        13,
        3,
        16,
        4.5,
      ],
      "line-opacity": 0,
      "line-opacity-transition": FADE,
    },
  };
}

export const MAP_STYLE: StyleSpecification = {
  version: 8,
  name: "Medellín · relevo",
  sources: {
    imagery: {
      type: "raster",
      tiles: [TILES.imagery],
      tileSize: 256,
      maxzoom: 19,
    },
    [TERRAIN_SOURCE]: {
      type: "raster-dem",
      tiles: [TILES.dem],
      tileSize: DEM_TILE_SIZE,
      maxzoom: DEM_MAXZOOM,
      encoding: "terrarium",
    },
    [HILLSHADE_SOURCE]: {
      type: "raster-dem",
      tiles: [TILES.dem],
      tileSize: DEM_TILE_SIZE,
      maxzoom: DEM_MAXZOOM,
      encoding: "terrarium",
    },
    // Países da América do Sul e o Panamá (Natural Earth 1:50m, domínio
    // público). `kind` separa a Colômbia dos demais.
    continente: {
      type: "geojson",
      data: "/historias/urbanismo-social/data/america-do-sul.json",
    },
    boundaries: {
      type: "geojson",
      data: "/historias/urbanismo-social/data/medellin-boundaries.json",
    },
    // Traçado do metrô (linhas A e B), das linhas de Metrocable, do Metroplús
    // (linhas 1 e 2), do bonde de Ayacucho (T-A) e do calçadão da rua 107,
    // extraído do OSM. `kind` separa os modos; `ref` é a linha.
    transporte: {
      type: "geojson",
      data: "/historias/urbanismo-social/data/medellin-transporte.json",
    },
    // Comunas 1 (Popular) e 2 (Santa Cruz), a área do PUI Nororiental (OSM).
    pui: {
      type: "geojson",
      data: "/historias/urbanismo-social/data/medellin-pui.json",
    },
  },
  layers: [
    {
      id: "satellite",
      type: "raster",
      source: "imagery",
      paint: { "raster-opacity": 1 },
    },
    {
      // Sombreamento sintético por cima da foto: destaca as encostas do vale,
      // que na imagem crua ficam achatadas em áreas muito iluminadas.
      id: "hillshade",
      type: "hillshade",
      source: HILLSHADE_SOURCE,
      paint: {
        "hillshade-method": "igor",
        "hillshade-exaggeration": 0.4,
        "hillshade-shadow-color": "#0a1622",
        "hillshade-highlight-color": "#fff4e0",
        "hillshade-accent-color": "#1b2a3a",
      },
    },
    // Daqui para baixo, só camadas de OVERLAYS: nascem apagadas e cada capítulo
    // acende as suas.
    {
      // Fronteiras dos países vizinhos, finas: só para situar a Colômbia.
      id: "fronteiras-continente",
      type: "line",
      source: "continente",
      filter: ["==", ["get", "kind"], "pais"],
      layout: { "line-join": "round" },
      paint: {
        "line-color": "#ffffff",
        "line-width": 0.7,
        "line-opacity": 0,
        "line-opacity-transition": FADE,
      },
    },
    {
      // Véu branco dentro da Colômbia, na mesma lógica do município.
      id: "colombia-preenchimento",
      type: "fill",
      source: "continente",
      filter: ["==", ["get", "kind"], "colombia"],
      paint: {
        "fill-color": "#ffffff",
        "fill-opacity": 0,
        "fill-opacity-transition": FADE,
      },
    },
    {
      id: "limite-colombia",
      type: "line",
      source: "continente",
      filter: ["==", ["get", "kind"], "colombia"],
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": "#ffffff",
        "line-width": 1.4,
        "line-opacity": 0,
        "line-opacity-transition": FADE,
      },
    },
    {
      // Véu branco dentro do município: destaca a cidade do resto do vale.
      id: "municipio-preenchimento",
      type: "fill",
      source: "boundaries",
      filter: ["==", ["get", "kind"], "municipio"],
      paint: {
        "fill-color": "#ffffff",
        "fill-opacity": 0,
        "fill-opacity-transition": FADE,
      },
    },
    {
      id: "limite-municipio",
      type: "line",
      source: "boundaries",
      filter: ["==", ["get", "kind"], "municipio"],
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": "#ffd166",
        "line-width": ["interpolate", ["linear"], ["zoom"], 9, 1.2, 14, 2.6],
        "line-opacity": 0,
        "line-opacity-transition": FADE,
      },
    },
    {
      id: "perimetro-urbano",
      type: "line",
      source: "boundaries",
      filter: ["==", ["get", "kind"], "urbano"],
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": "#4cc9f0",
        "line-width": ["interpolate", ["linear"], ["zoom"], 9, 1.6, 14, 3],
        "line-opacity": 0,
        "line-opacity-transition": FADE,
        "line-dasharray": [2, 1.5],
      },
    },
    {
      id: "pui-preenchimento",
      type: "fill",
      source: "pui",
      paint: {
        "fill-color": COR_PUI,
        "fill-opacity": 0,
        "fill-opacity-transition": FADE,
      },
    },
    {
      id: "pui-limite",
      type: "line",
      source: "pui",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": COR_PUI,
        "line-width": ["interpolate", ["linear"], ["zoom"], 11, 1.5, 15, 3],
        "line-opacity": 0,
        "line-opacity-transition": FADE,
      },
    },
    linhaDeSuperficie("metroplus", "metroplus", COR_METROPLUS),
    linhaDeSuperficie("tranvia", "tranvia", COR_TRANVIA),
    {
      // Calçadão da rua 107: largo, logo abaixo do cabo da linha K.
      id: "rua-107",
      type: "line",
      source: "transporte",
      filter: ["==", ["get", "kind"], "paseo"],
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": COR_PASEO,
        "line-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          13,
          4,
          15,
          11,
          17,
          20,
        ],
        "line-opacity": 0,
        "line-opacity-transition": FADE,
      },
    },
    linhaDeMetro("metro-a", "A"),
    linhaDeMetro("metro-b", "B"),
    linhaDeMetrocable("metrocable-outras", ["L", "H", "M", "P"]),
    linhaDeMetrocable("metrocable-j", ["J"]),
    linhaDeMetrocable("metrocable-k", ["K"]),
    {
      // Estações do metrô (linhas A e B), por cima dos trilhos.
      id: "estacoes-metro",
      type: "circle",
      source: "transporte",
      filter: ["==", ["get", "kind"], "estacao-metro"],
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 2.5, 14, 5],
        "circle-color": "#fff",
        "circle-stroke-color": COR_METRO,
        "circle-stroke-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          10,
          1.5,
          14,
          2.5,
        ],
        "circle-opacity": 0,
        "circle-stroke-opacity": 0,
        "circle-opacity-transition": FADE,
        "circle-stroke-opacity-transition": FADE,
      },
    },
  ],
  sky: {
    "sky-color": "#0d1b34",
    "horizon-color": "#88a9cf",
    "fog-color": "#c3d3e3",
    "fog-ground-blend": 0.55,
    "horizon-fog-blend": 0.6,
    "sky-horizon-blend": 0.7,
    "atmosphere-blend": [
      "interpolate",
      ["linear"],
      ["zoom"],
      0,
      1,
      10,
      0.6,
      13,
      0.2,
    ],
  },
  terrain: { source: TERRAIN_SOURCE, exaggeration: 1.5 },
};
