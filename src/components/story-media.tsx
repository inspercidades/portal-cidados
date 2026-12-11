"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

const CYCLE_MS = 500;
/** A sequência de transporte troca de clipe antes do vídeo acabar. */
const TRANSPORT_CLIP_MS = 3000;

export function isStoryVideo(src: string) {
  return src.toLowerCase().endsWith(".mp4");
}

function isTransportClip(src: string) {
  return src.includes("/assets/viz5/");
}

/**
 * Capas muito horizontais em que o assunto está no lado direito.
 * O card recorta com object-cover; sem isso o centro esconde esse lado.
 */
const RIGHT_CROP = new Set([
  "/assets/viz2/01-capa.webp",
  "/assets/viz2/03.webp",
  "/assets/viz2/04.webp",
]);

function fitClassName(src: string, fit: "cover" | "contain") {
  if (fit === "contain") return "object-contain";
  return RIGHT_CROP.has(src) ? "object-cover object-right" : "object-cover";
}

/** Troca fotos a cada 500 ms. Um vídeo toca até o fim, exceto transporte, que avança em 3 s. */
export function useStoryMediaCycle(images: readonly string[], active: boolean) {
  const [index, setIndex] = useState(0);
  const count = images.length;
  const frame = images[index] ?? images[0] ?? "";
  const src = active ? frame : (images[0] ?? "");
  const playing = active && isStoryVideo(src);

  useEffect(() => {
    if (!active) {
      setIndex(0);
      return;
    }
    const current = images[index] ?? "";
    if (count <= 1) return;
    if (isStoryVideo(current) && !isTransportClip(current)) return;
    const delay = isTransportClip(current) ? TRANSPORT_CLIP_MS : CYCLE_MS;
    const timer = window.setTimeout(() => {
      setIndex((value) => (value + 1) % count);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [active, count, images, index]);

  const onEnded = useCallback(() => {
    if (count <= 1) return;
    setIndex((value) => (value + 1) % count);
  }, [count]);

  return { src, playing, onEnded };
}

/** Safari no iOS não pinta o quadro 0 de um vídeo que nunca deu play. */
const FIRST_FRAME = "#t=0.1";

function stillSrc(src: string) {
  return src.includes("#") ? src : `${src}${FIRST_FRAME}`;
}

function StoryVideo({
  src,
  alt,
  fitClass,
  playing,
  loop,
  onEnded,
}: {
  src: string;
  alt: string;
  fitClass: string;
  playing: boolean;
  loop: boolean;
  onEnded?: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const hasPlayed = useRef(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;

    if (playing) {
      hasPlayed.current = true;
      const play = () => {
        video.play().catch(() => {});
      };
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) play();
      else video.addEventListener("loadeddata", play, { once: true });
      return () => video.removeEventListener("loadeddata", play);
    }

    // pause() e currentTime = 0 no primeiro load apagam o quadro no iOS.
    if (!hasPlayed.current) return;

    video.pause();
    const rewind = () => {
      try {
        video.currentTime = 0.1;
      } catch {
        // O quadro ainda não está disponível.
      }
    };
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) rewind();
    else video.addEventListener("loadedmetadata", rewind, { once: true });
    return () => video.removeEventListener("loadedmetadata", rewind);
  }, [playing]);

  return (
    <span className="pointer-events-none absolute inset-0 block [transform:translateZ(0)]">
      <video
        ref={ref}
        src={stillSrc(src)}
        muted
        playsInline
        preload="auto"
        loop={loop}
        onEnded={playing && !loop ? onEnded : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={`h-full w-full [-webkit-mask-image:radial-gradient(circle,#fff_100%,#000_100%)] [mask-image:radial-gradient(circle,#fff_100%,#000_100%)] ${fitClass}`}
      />
    </span>
  );
}

export function StoryMedia({
  src,
  alt,
  sizes,
  priority = false,
  eager = false,
  fit = "cover",
  playing = false,
  loop = false,
  onEnded,
}: {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  /** Carrega já, sem esperar o card chegar perto da tela. */
  eager?: boolean;
  fit?: "cover" | "contain";
  playing?: boolean;
  loop?: boolean;
  onEnded?: () => void;
}) {
  if (!src) return null;
  const fitClass = fitClassName(src, fit);
  if (isStoryVideo(src)) {
    return (
      <StoryVideo
        key={src}
        src={src}
        alt={alt}
        fitClass={fitClass}
        playing={playing}
        loop={loop}
        onEnded={onEnded}
      />
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      loading={eager && !priority ? "eager" : undefined}
      draggable={false}
      className={fitClass}
    />
  );
}

export function StoryCycleMedia({
  images,
  active,
  alt,
  sizes,
  priority = false,
  eager = false,
}: {
  images: readonly string[];
  active: boolean;
  alt: string;
  sizes?: string;
  priority?: boolean;
  eager?: boolean;
}) {
  const { src, playing, onEnded } = useStoryMediaCycle(images, active);
  return (
    <StoryMedia
      src={src}
      alt={alt}
      sizes={sizes}
      priority={priority}
      eager={eager}
      playing={playing}
      onEnded={playing ? onEnded : undefined}
    />
  );
}
