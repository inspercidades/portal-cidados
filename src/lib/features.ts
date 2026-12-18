import { toInternalPath } from "@/i18n/routing";

/** Rota da história de transporte. Fica oculta até a flag ser ligada. */
export const HABITACAO_STORY_PATH = "/historias/habitacao";

/** Rota da história de urbanismo social (Medellín). Fica oculta até a flag ser ligada. */
export const URBANISMO_SOCIAL_STORY_PATH = "/historias/urbanismo-social";

/**
 * Só a string "true" publica a história. Ausente, vazia ou qualquer outro
 * valor mantém a rota, a home e o índice sem ela.
 *
 * O acesso é estático de propósito: o Next só embute `NEXT_PUBLIC_*` assim.
 */
export function isHabitacaoStoryEnabled() {
  return process.env.NEXT_PUBLIC_FEATURE_HABITACAO === "true";
}

export function isHabitacaoStoryPath(pathname: string) {
  const path = toInternalPath(pathname);
  return (
    path === HABITACAO_STORY_PATH || path.startsWith(`${HABITACAO_STORY_PATH}/`)
  );
}

export function isUrbanismoSocialStoryEnabled() {
  return process.env.NEXT_PUBLIC_FEATURE_URBANISMO_SOCIAL === "true";
}

export function isUrbanismoSocialStoryPath(pathname: string) {
  const path = toInternalPath(pathname);
  return (
    path === URBANISMO_SOCIAL_STORY_PATH ||
    path.startsWith(`${URBANISMO_SOCIAL_STORY_PATH}/`)
  );
}
