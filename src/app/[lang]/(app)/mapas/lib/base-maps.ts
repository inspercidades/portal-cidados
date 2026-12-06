// Mapas base do geoportal. Todos são estilos Mapbox: o custo é o map load,
// igual para qualquer estilo, e os tiles já vêm incluídos nele.
//
// Sem imports: os testes carregam o arquivo por transpile.

export const BASE_MAP_IDS = ["light", "dark", "satellite"] as const;

export type BaseMapId = (typeof BASE_MAP_IDS)[number];

export const DEFAULT_BASE_MAP: BaseMapId = "light";

export const BASE_MAP_STYLES: Record<BaseMapId, string> = {
  // Colorido da mesma família do dark-v11 (mesmos dados, paleta de ruas).
  light: "mapbox://styles/mapbox/streets-v12",
  dark: "mapbox://styles/mapbox/dark-v11",
  satellite: "mapbox://styles/mapbox/satellite-streets-v12",
};

export function isBaseMapId(value: unknown): value is BaseMapId {
  return (
    typeof value === "string" &&
    (BASE_MAP_IDS as readonly string[]).includes(value)
  );
}
