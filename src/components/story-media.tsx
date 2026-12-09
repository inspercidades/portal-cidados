"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

const CYCLE_MS = 500;

export function isStoryVideo(src: string) {
  return src.toLowerCase().endsWith(".mp4");
}

/** Troca fotos a cada 500 ms. Um vídeo toca até o fim e só então avança. */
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
    if (count <= 1 || isStoryVideo(images[index] ?? "")) return;
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % count);
    }, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [active, count, images, index]);

  const onEnded = useCallback(() => {
    if (count <= 1) return;
    setIndex((value) => (value + 1) % count);
  }, [count]);

  return { src, playing, onEnded };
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

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;

    if (playing) {
      const play = () => {
        video.play().catch(() => {});
      };
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) play();
      else video.addEventListener("loadeddata", play, { once: true });
      return () => video.removeEventListener("loadeddata", play);
    }

    video.pause();
    const showFrame = () => {
      if (video.currentTime >= 0.01) return;
      try {
        video.currentTime = 0.01;
      } catch {
        // O quadro ainda não está disponível.
      }
    };
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) showFrame();
    else video.addEventListener("loadedmetadata", showFrame, { once: true });
    return () => video.removeEventListener("loadedmetadata", showFrame);
  }, [playing]);

  return (
    <video
      ref={ref}
      src={src}
      muted
      playsInline
      preload="auto"
      loop={loop}
      onEnded={playing && !loop ? onEnded : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={`absolute inset-0 h-full w-full ${fitClass}`}
    />
  );
}

export function StoryMedia({
  src,
  alt,
  sizes,
  priority = false,
  fit = "cover",
  playing = false,
  loop = false,
  onEnded,
}: {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  fit?: "cover" | "contain";
  playing?: boolean;
  loop?: boolean;
  onEnded?: () => void;
}) {
  if (!src) return null;
  const fitClass = fit === "contain" ? "object-contain" : "object-cover";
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
}: {
  images: readonly string[];
  active: boolean;
  alt: string;
  sizes?: string;
  priority?: boolean;
}) {
  const { src, playing, onEnded } = useStoryMediaCycle(images, active);
  return (
    <StoryMedia
      src={src}
      alt={alt}
      sizes={sizes}
      priority={priority}
      playing={playing}
      onEnded={playing ? onEnded : undefined}
    />
  );
}
