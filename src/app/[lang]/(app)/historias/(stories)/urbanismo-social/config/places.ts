/**
 * Lugares que os capítulos rotulam no mapa. As coordenadas das bibliotecas, das
 * escadas e das estações saem do OSM (centroide do lote, ou a ponta do cabo do
 * Metrocable). "Centro" e "Andalucía" são rótulos de área, não endereços.
 */
export type PlaceKind =
  | "biblioteca"
  | "estacao"
  | "obra"
  | "area"
  | "cidade"
  | "pui"
  | "pais"
  | "vizinho"
  | "ponto";

export type Place = {
  name: string;
  /** Rótulo curto, para capítulos que mostram vários lugares próximos. */
  short?: string;
  kind: PlaceKind;
  longitude: number;
  latitude: number;
  /**
   * Desloca o rótulo do ponto (px) e desenha uma linha de chamada. O MapCanvas
   * só aplica em tela estreita (≤720px); no desktop o balão fica empilhado.
   */
  callout?: { x: number; y: number };
};

export const PLACES = {
  // Centro geográfico (centroide de área) do polígono do município em
  // public/data/medellin-boundaries.json.
  medellin: {
    name: "Medellín",
    kind: "cidade",
    longitude: -75.6115,
    latitude: 6.2573,
  },

  // Vista do continente: o nome do país, deslocado para sudeste para não
  // encostar no ponto de Medellín, e a cidade como ponto (centro urbano).
  colombia: { name: "Colômbia", kind: "pais", longitude: -72.6, latitude: 2.6 },
  medellinPonto: {
    name: "Medellín",
    kind: "ponto",
    longitude: -75.5636,
    latitude: 6.2442,
  },
  // Vizinhos, em tom mais apagado: posições aproximadas no interior de cada país.
  // A leste do centro do país, para não ser cortado na borda da tela do celular.
  panama: { name: "Panamá", kind: "vizinho", longitude: -79.3, latitude: 8.9 },
  venezuela: {
    name: "Venezuela",
    kind: "vizinho",
    longitude: -66,
    latitude: 7.4,
  },
  equador: {
    name: "Equador",
    kind: "vizinho",
    longitude: -78.3,
    latitude: -1.6,
  },
  peru: { name: "Peru", kind: "vizinho", longitude: -75, latitude: -10 },
  brasil: { name: "Brasil", kind: "vizinho", longitude: -58, latitude: -8 },
  bolivia: {
    name: "Bolívia",
    kind: "vizinho",
    longitude: -64.6,
    latitude: -16.8,
  },

  centro: {
    name: "Centro",
    kind: "area",
    longitude: -75.5686,
    latitude: 6.2518,
  },
  // Centroides das comunas 1 e 2 (public/data/medellin-pui.json).
  popular: {
    name: "Comuna 1 · Popular",
    kind: "area",
    longitude: -75.5442,
    latitude: 6.2936,
  },
  santaCruz: {
    name: "Comuna 2 · Santa Cruz",
    kind: "area",
    longitude: -75.5545,
    latitude: 6.2984,
  },
  /*
   * Os sete PUIs de 2004 a 2011, numerados como na figura 32 de "Ciudad sin
   * muros" (EAFIT, 2024). Posições aproximadas, a partir do OSM: centro das
   * comunas de cada PUI, o barrio Moravia e o curso da quebrada La Iguaná. Os
   * PUIs 3 e 4, as duas fases da Comuna 13, dividem um marcador.
   */
  /*
   * Callouts espalham os balões: 5 sobe e 2 desce (deixam de se empilhar);
   * 7 sobe e 3–4 descem; 1 e 6 puxam para dentro da tela, longe da borda.
   */
  puiNororiental: {
    name: "1 · PUI Nororiental",
    short: "1 · Nororiental",
    kind: "pui",
    longitude: -75.549,
    latitude: 6.296,
    // Sobe à direita: o 5 sobe à esquerda, e os dois deixam de se cobrir.
    callout: { x: 34, y: -42 },
  },
  puiMoravia: {
    name: "2 · Moravia",
    short: "2 · Moravia",
    kind: "pui",
    longitude: -75.5669,
    latitude: 6.279,
    callout: { x: 18, y: 40 },
  },
  puiComuna13: {
    name: "3 e 4 · PUI Comuna 13",
    short: "3–4 · Comuna 13",
    kind: "pui",
    longitude: -75.6165,
    latitude: 6.2585,
    callout: { x: -20, y: 38 },
  },
  puiNoroccidental: {
    name: "5 · PUI Noroccidental",
    short: "5 · Noroccidental",
    kind: "pui",
    longitude: -75.5735,
    latitude: 6.2935,
    callout: { x: -22, y: -48 },
  },
  puiCentroriental: {
    name: "6 · PUI Centroriental",
    short: "6 · Centroriental",
    kind: "pui",
    longitude: -75.548,
    latitude: 6.24,
    callout: { x: 12, y: 44 },
  },
  puiIguana: {
    name: "7 · PUI La Iguaná",
    short: "7 · La Iguaná",
    kind: "pui",
    longitude: -75.6267,
    latitude: 6.2751,
    callout: { x: -38, y: -36 },
  },
  andalucia: {
    name: "Andalucía",
    kind: "area",
    longitude: -75.5523,
    latitude: 6.2965,
  },

  acevedo: {
    name: "Estação Acevedo",
    short: "Acevedo",
    kind: "estacao",
    longitude: -75.5584,
    latitude: 6.3003,
  },
  // Vértice do cabo da linha K onde ele muda de direção (OSM): a estação.
  estacaoAndalucia: {
    name: "Estação Andalucía",
    short: "Andalucía",
    kind: "estacao",
    longitude: -75.5523,
    latitude: 6.2965,
  },
  santoDomingo: {
    name: "Estação Santo Domingo Savio",
    short: "Santo Domingo",
    kind: "estacao",
    longitude: -75.5416,
    latitude: 6.2931,
  },

  escadas: {
    name: "Escadas rolantes",
    kind: "obra",
    longitude: -75.6219,
    latitude: 6.2483,
    // No celular (Comuna 13) sobe à esquerda; San Javier sobe à direita.
    callout: { x: -40, y: -36 },
  },

  bibEspana: {
    name: "Parque Biblioteca España",
    short: "España",
    kind: "biblioteca",
    longitude: -75.5441,
    latitude: 6.2947,
  },
  bibSanJavier: {
    name: "Parque Biblioteca San Javier",
    short: "San Javier",
    kind: "biblioteca",
    longitude: -75.6134,
    latitude: 6.2545,
    // Comuna 13: sobe à direita para não cobrir as escadas (à esquerda).
    callout: { x: 40, y: -36 },
  },
  bibLeonDeGreiff: {
    name: "Parque Biblioteca León de Greiff",
    short: "León de Greiff",
    kind: "biblioteca",
    longitude: -75.554,
    latitude: 6.2515,
  },
  bibLaQuintana: {
    name: "Parque Biblioteca La Quintana",
    short: "La Quintana",
    kind: "biblioteca",
    longitude: -75.5835,
    latitude: 6.2854,
  },
  bibBelen: {
    name: "Parque Biblioteca Belén",
    short: "Belén",
    kind: "biblioteca",
    longitude: -75.5982,
    latitude: 6.2239,
  },
} satisfies Record<string, Place>;

export type PlaceId = keyof typeof PLACES;
