const media = "/historias/habitacao";

export const coverVideo = `${media}/capa-r02.mp4`;
export const neighborhoodImage = `${media}/bairro-r02.jpg`;
export const coverStill = `${media}/capa-r01.jpg`;
export const trainVideo = `${media}/train-r01.mp4`;
export const buildVideo = `${media}/build-r01.mp4`;
export const closingVideo = `${media}/final-geral.mp4`;

export const zonesUrl = `${media}/data/zonas_od_sp.geojson`;
export const trainModelUrl = `${media}/models/trem-linha6.glb`;

/** Accent from the prototype. Body text stays dark so long copy stays readable. */
export const brandColor = "#2BA680";
export const inkColor = "#3F3F3F";

export const imagesToPreload = [neighborhoodImage, coverStill];
export const videosToPreload = [
  coverVideo,
  trainVideo,
  buildVideo,
  closingVideo,
];
