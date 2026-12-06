// Medidas da barra do mapa. Sem imports: os testes carregam o arquivo por transpile.

/** Abaixo desta largura do mapa, a barra ocupa a faixa inteira. */
export const DOCK_MOBILE_MAX = 768;
/** Padding horizontal da âncora (`px-4` dos dois lados). */
export const DOCK_GUTTER = 32;
/** Borda de 1px de cada lado, somada à largura do conteúdo no desktop. */
export const DOCK_BORDER = 2;
/** A faixa "Deslizar | Lado a lado" precisa caber as duas colunas. */
export const COMPARE_STRIP_MIN = 340;

export interface DockWidthInput {
  /** Largura da área do mapa, em px. */
  mapWidth: number;
  /** Largura natural da fileira de botões. */
  row: number;
  /** Largura natural do card aberto, ou 0 se nenhum está aberto. */
  panel: number;
  /** A faixa de comparação está visível (comparação ligada e nenhum card aberto). */
  strip: boolean;
}

/**
 * Largura da barra. No celular ela preenche a área útil; no desktop acompanha
 * o conteúdo, com um mínimo quando a faixa de comparação está aberta, e nunca
 * passa da área do mapa.
 */
export function dockWidth(input: DockWidthInput): number {
  const room = Math.max(0, input.mapWidth - DOCK_GUTTER);
  if (input.mapWidth < DOCK_MOBILE_MAX) return room;
  const inner =
    input.panel > 0
      ? Math.max(input.panel, input.row)
      : input.strip
        ? Math.max(input.row, COMPARE_STRIP_MIN)
        : input.row;
  return Math.min(room, inner + DOCK_BORDER);
}

export interface ScaleClearanceInput {
  mapWidth: number;
  dockWidth: number;
  dockHeight: number;
  scaleWidth: number;
  /** Distância da barra até a borda de baixo (inclui a safe area, se houver). */
  edge?: number;
  gap?: number;
}

/**
 * `bottom` da escala. Ela fica na borda quando cabe à direita da barra e sobe
 * para cima da barra quando as duas se cruzariam — no celular a barra ocupa
 * a largura toda, então a escala sempre sobe.
 */
export function scaleBottom(input: ScaleClearanceInput): number {
  const edge = input.edge ?? 16;
  const gap = input.gap ?? 8;
  if (input.mapWidth <= 0 || input.dockWidth <= 0 || input.dockHeight <= 0) {
    return edge;
  }
  const dockLeft = (input.mapWidth - input.dockWidth) / 2;
  const dockRight = dockLeft + input.dockWidth;
  const scaleLeft = input.mapWidth - edge - input.scaleWidth;
  if (scaleLeft >= dockRight + gap) return edge;
  return edge + input.dockHeight + gap;
}
