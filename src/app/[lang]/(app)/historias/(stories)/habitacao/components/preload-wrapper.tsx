"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { useStoryCopy } from "@/i18n/story-copy";
import { StoryLogos } from "../../../components/story-logos";
import { coverVideo } from "../constants";

gsap.registerPlugin(ScrollTrigger);

const MAX_LOADING_MS = 15_000;

const MapReadyContext = createContext<() => void>(() => {});

export function useMapReady() {
  return useContext(MapReadyContext);
}

const preloadImage = (src: string): Promise<void> =>
  new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });

const preloadVideo = (src: string): Promise<void> =>
  new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.oncanplaythrough = () => resolve();
    video.onerror = () => resolve();
    video.src = src;
    video.load();
  });

const waitForWindowLoad = (): Promise<void> =>
  new Promise((resolve) => {
    if (document.readyState === "complete") {
      resolve();
      return;
    }
    window.addEventListener("load", () => resolve(), { once: true });
  });

export function PreloadWrapper({
  children,
  imageSources,
  videoSources = [coverVideo],
}: {
  children: ReactNode;
  imageSources: string[];
  videoSources?: string[];
}) {
  const copy = useStoryCopy<HabitacaoCopy>();
  const [isReady, setIsReady] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  const resolveMapReadyRef = useRef<() => void>(() => {});
  const mapReadyPromiseRef = useRef<Promise<void>>(
    new Promise<void>((resolve) => {
      resolveMapReadyRef.current = resolve;
    }),
  );

  useLayoutEffect(() => {
    const mapReadyPromise = mapReadyPromiseRef.current;
    document.body.style.overflow = "hidden";
    let mounted = true;

    const finishLoading = () => {
      if (!mounted) return;
      setFadeOut(true);
      setTimeout(() => {
        if (!mounted) return;
        document.body.style.overflow = "";
        setIsReady(true);
        requestAnimationFrame(() => ScrollTrigger.refresh());
      }, 600);
    };

    Promise.race([
      Promise.all([
        ...imageSources.map(preloadImage),
        ...videoSources.map(preloadVideo),
        mapReadyPromise,
        document.fonts.ready,
        waitForWindowLoad(),
      ]),
      new Promise<void>((resolve) => setTimeout(resolve, MAX_LOADING_MS)),
    ]).then(finishLoading);

    return () => {
      mounted = false;
      document.body.style.overflow = "";
    };
  }, [imageSources, videoSources]);

  return (
    <MapReadyContext.Provider value={resolveMapReadyRef.current}>
      <div className={isReady ? undefined : "h-screen overflow-hidden"}>
        {children}
      </div>
      {!isReady && (
        <div
          className={`fixed inset-0 z-999 transition-opacity duration-500 ${
            fadeOut ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 h-full w-full object-cover"
            src={coverVideo}
          />
          <div className="absolute inset-0 bg-white/70 backdrop-blur-sm" />
          <div className="absolute top-16 right-0 left-0 z-20 flex flex-col items-center px-6 md:px-12 lg:px-24">
            <StoryLogos hoverable={false} />
          </div>
          <div className="absolute inset-0 z-10 mx-auto flex w-full max-w-4xl flex-col items-center justify-center px-6 text-center min-[1360px]:max-w-none">
            <div className="blur-sm">
              <h1 className="pt-20 font-sans text-[23px] font-bold leading-[44px] text-[#3F3F3F] lg:text-[33px] lg:leading-[48px]">
                <span className="block min-[1360px]:whitespace-nowrap">
                  {copy.intro.titleLine1}
                </span>
                <span className="block">{copy.intro.titleLine2}</span>
              </h1>
              <p className="mt-4 font-sans text-base text-[#414042]">
                {copy.intro.authors}
                <br />
                {copy.intro.published}
              </p>
            </div>
          </div>
          <div className="absolute inset-0 z-30 flex items-center justify-center">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 animate-bounce rounded-full bg-[#012a4a] [animation-delay:-0.3s]" />
              <div className="h-2 w-2 animate-bounce rounded-full bg-[#012a4a] [animation-delay:-0.15s]" />
              <div className="h-2 w-2 animate-bounce rounded-full bg-[#012a4a]" />
            </div>
          </div>
        </div>
      )}
    </MapReadyContext.Provider>
  );
}
