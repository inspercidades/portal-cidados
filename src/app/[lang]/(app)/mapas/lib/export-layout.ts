// Geometria da imagem exportada. Sem imports: os testes carregam o arquivo
// por transpile. O desenho em si fica em `engine/export-map.ts`.

/** A4 deitado, 297mm por 210mm. */
export const A4_LANDSCAPE = 297 / 210;
/** A4 em pé, quando o mapa na tela está mais alto do que largo. */
export const A4_PORTRAIT = 210 / 297;

export function isPortraitFrame(cssWidth: number, cssHeight: number): boolean {
  return cssHeight > cssWidth;
}

/** Tamanho da folha em pixels, na proporção A4, a partir da largura do mapa. */
export function exportFrame(
  sourceWidth: number,
  portrait: boolean,
): { width: number; height: number } {
  const aspect = portrait ? A4_PORTRAIT : A4_LANDSCAPE;
  const width = Math.max(1, Math.round(sourceWidth));
  const height = Math.max(1, Math.round(width / aspect));
  return { width, height };
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Recorte cover a partir do centro: o mapa preenche o quadro sem distorcer. */
export function coverCrop(
  sourceWidth: number,
  sourceHeight: number,
  frameWidth: number,
  frameHeight: number,
): CropRect {
  const sw = Math.max(1, sourceWidth);
  const sh = Math.max(1, sourceHeight);
  const cover = Math.max(frameWidth / sw, frameHeight / sh);
  const width = frameWidth / cover;
  const height = frameHeight / cover;
  return {
    x: (sw - width) / 2,
    y: (sh - height) / 2,
    width,
    height,
  };
}

export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MapSlice {
  source: PixelRect;
  dest: PixelRect;
}

export interface SwipeComposite {
  before: MapSlice;
  after: MapSlice;
  divider: PixelRect;
}

function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0.5;
  return Math.min(1, Math.max(0, value));
}

/**
 * Os dois mapas do modo deslizante, recortados pela barra. `orientation`
 * "vertical" é a barra que corre na horizontal (esquerda/direita).
 */
export function swipeComposite(
  width: number,
  height: number,
  ratio: number,
  orientation: "vertical" | "horizontal",
): SwipeComposite {
  const line = 4;
  const cutRatio = clamp01(ratio);
  if (orientation === "horizontal") {
    const cut = Math.round(height * cutRatio);
    return {
      before: {
        source: { x: 0, y: 0, width, height: cut },
        dest: { x: 0, y: 0, width, height: cut },
      },
      after: {
        source: { x: 0, y: cut, width, height: Math.max(0, height - cut) },
        dest: { x: 0, y: cut, width, height: Math.max(0, height - cut) },
      },
      divider: { x: 0, y: cut - line / 2, width, height: line },
    };
  }
  const cut = Math.round(width * cutRatio);
  return {
    before: {
      source: { x: 0, y: 0, width: cut, height },
      dest: { x: 0, y: 0, width: cut, height },
    },
    after: {
      source: { x: cut, y: 0, width: Math.max(0, width - cut), height },
      dest: { x: cut, y: 0, width: Math.max(0, width - cut), height },
    },
    divider: { x: cut - line / 2, y: 0, width: line, height },
  };
}

export interface SplitComposite {
  before: PixelRect;
  after: PixelRect;
  divider: PixelRect;
}

/** Lado a lado (ou empilhado), com a faixa branca no meio. */
export function splitComposite(
  width: number,
  height: number,
  orientation: "vertical" | "horizontal",
  divider = 4,
): SplitComposite {
  if (orientation === "horizontal") {
    const pane = Math.max(0, Math.round((height - divider) / 2));
    return {
      before: { x: 0, y: 0, width, height: pane },
      after: {
        x: 0,
        y: pane + divider,
        width,
        height: Math.max(0, height - pane - divider),
      },
      divider: { x: 0, y: pane, width, height: divider },
    };
  }
  const pane = Math.max(0, Math.round((width - divider) / 2));
  return {
    before: { x: 0, y: 0, width: pane, height },
    after: {
      x: pane + divider,
      y: 0,
      width: Math.max(0, width - pane - divider),
      height,
    },
    divider: { x: pane, y: 0, width: divider, height },
  };
}

/** Quebra o texto em linhas que cabem em `maxWidth`, medido por quem chama. */
export function wrapLines(
  text: string,
  maxWidth: number,
  measure: (line: string) => number,
): string[] {
  const words = text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  if (words.length === 0 || maxWidth <= 0) return [];
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Título virando nome de arquivo: sem acento, sem pontuação, com teto de tamanho. */
function filenameSlug(title: string): string {
  const slug = title
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug || "mapa";
}

/** Data e hora locais, não UTC: perto da meia-noite o nome tem de ser o de quem baixa. */
export function exportFilename(
  title: string,
  date: Date,
  extension: "png" | "jpg",
): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  const stamp = `${year}-${month}-${day}-${hours}-${minutes}-${seconds}`;
  return `${filenameSlug(title)}-${stamp}.${extension}`;
}

export interface FooterParts {
  source: string;
  sourcePrefix: string;
  showSource: boolean;
  date: string;
  showDate: boolean;
  attribution: string;
}

/**
 * Rodapé da imagem. A atribuição do Mapbox entra sempre: não é uma opção
 * desmarcada, os termos exigem o crédito na imagem.
 */
export function exportFooter(parts: FooterParts): string {
  const credit = parts.attribution.trim() || "© Mapbox © OpenStreetMap";
  const items = [
    parts.showSource && parts.source.trim()
      ? `${parts.sourcePrefix}${parts.source.trim()}`
      : "",
    parts.showDate && parts.date.trim() ? parts.date.trim() : "",
    credit,
  ].filter((item) => item.length > 0);
  return items.join("  ·  ");
}
