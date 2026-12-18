/** Texto com trechos entre **asteriscos duplos** em negrito. */
export function comDestaques(texto: string) {
  return texto.split(/\*\*(.+?)\*\*/g).map((parte, i) =>
    i % 2 === 1 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: segmentos estáticos do split
      <strong key={`${parte}-${i}`}>{parte}</strong>
    ) : (
      parte
    ),
  );
}
