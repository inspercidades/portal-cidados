"use client";

import { Share2 } from "lucide-react";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";
import { StoryLogos } from "../../../components/story-logos";

import "../urbanismo-social.css";

const MAX_LOADING_MS = 15_000;
/** Garante que o overlay seja perceptível mesmo com assets em cache. */
const MIN_LOADING_MS = 900;

const MapReadyContext = createContext<() => void>(() => {});
const PreloadReadyContext = createContext(false);

export function useMapReady() {
  return useContext(MapReadyContext);
}

/** `false` enquanto o overlay de loading está ativo (Lenis deve esperar). */
export function usePreloadReady() {
  return useContext(PreloadReadyContext);
}

const preloadImage = (src: string): Promise<void> =>
  new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });

const waitForWindowLoad = (): Promise<void> =>
  new Promise((resolve) => {
    if (document.readyState === "complete") {
      resolve();
      return;
    }
    window.addEventListener("load", () => resolve(), { once: true });
  });

const waitMs = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function pinScrollTop() {
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

function lockPageScroll() {
  history.scrollRestoration = "manual";
  pinScrollTop();
  document.documentElement.style.overflow = "hidden";
  document.body.style.overflow = "hidden";
  document.body.style.position = "fixed";
  document.body.style.top = "0";
  document.body.style.left = "0";
  document.body.style.right = "0";
  document.body.style.width = "100%";
}

function unlockPageScroll() {
  document.documentElement.style.overflow = "";
  document.body.style.overflow = "";
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.left = "";
  document.body.style.right = "";
  document.body.style.width = "";
  pinScrollTop();
}

/**
 * Overlay opaco que mimetiza a capa (logos + título + subtítulo) enquanto o
 * mapa e os assets carregam. Fundo escuro — sem foto de preview.
 *
 * Importante: o shell do overlay NÃO usa a classe `.urbanismo-social` (ela
 * define `position: relative` e derruba o `fixed` do Tailwind).
 */
export function PreloadWrapper({
  children,
  imageSources,
}: {
  children: ReactNode;
  imageSources: readonly string[];
}) {
  const copy = useStoryCopy<UrbanismoSocialCopy>();
  const [isReady, setIsReady] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);

  const mapReadyRef = useRef(false);
  const resolveMapReadyRef = useRef<(() => void) | null>(null);
  const mapReadyPromiseRef = useRef<Promise<void>>(
    new Promise<void>((resolve) => {
      resolveMapReadyRef.current = resolve;
    }),
  );

  const signalMapReady = useCallback(() => {
    if (mapReadyRef.current) return;
    mapReadyRef.current = true;
    resolveMapReadyRef.current?.();
  }, []);

  useLayoutEffect(() => {
    lockPageScroll();

    const onScroll = () => pinScrollTop();
    window.addEventListener("scroll", onScroll, { passive: false });

    let mounted = true;
    const startedAt = performance.now();

    const mapReadyPromise = mapReadyRef.current
      ? Promise.resolve()
      : mapReadyPromiseRef.current;

    const finishLoading = async () => {
      if (!mounted) return;
      const elapsed = performance.now() - startedAt;
      if (elapsed < MIN_LOADING_MS) {
        await waitMs(MIN_LOADING_MS - elapsed);
      }
      if (!mounted) return;

      // Tirar o pin ANTES de liberar o scroll — senão cada scroll (e o settle
      // do Lenis) chama pinScrollTop e a página volta pra capa.
      window.removeEventListener("scroll", onScroll);

      pinScrollTop();
      setFadeOut(true);
      await waitMs(600);
      if (!mounted) return;

      unlockPageScroll();
      pinScrollTop();
      requestAnimationFrame(() => {
        pinScrollTop();
        setIsReady(true);
      });
    };

    Promise.race([
      Promise.all([
        ...imageSources.map(preloadImage),
        mapReadyPromise,
        document.fonts.ready,
        waitForWindowLoad(),
      ]),
      waitMs(MAX_LOADING_MS),
    ]).then(finishLoading);

    return () => {
      mounted = false;
      window.removeEventListener("scroll", onScroll);
      // Strict Mode remonta em seguida: não liberar overflow aqui.
    };
  }, [imageSources]);

  // Safety net se o usuário navegar embora com o body ainda travado.
  useLayoutEffect(() => {
    return () => {
      unlockPageScroll();
    };
  }, []);

  const handleShare = async () => {
    const shareData = {
      title: copy.cover.title,
      text: copy.share.text,
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert(copy.share.copied);
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        console.error(copy.share.error, err);
      }
    }
  };

  return (
    <MapReadyContext.Provider value={signalMapReady}>
      <PreloadReadyContext.Provider value={isReady}>
        <div className={isReady ? undefined : "h-screen overflow-hidden"}>
          {children}
        </div>
        {!isReady && (
          <div
            className={`fixed inset-0 z-[9999] transition-opacity duration-500 ${
              fadeOut ? "pointer-events-none opacity-0" : "opacity-100"
            }`}
            style={{ background: "#0e171d" }}
            aria-busy="true"
            aria-live="polite"
          >
            {/*
              Wrapper interno com a classe da história (tokens/tipografia).
              position absolute evita o `position: relative` de .urbanismo-social
              sobrescrever o fixed do shell.
            */}
            <div
              className="urbanismo-social"
              style={{ position: "absolute", inset: 0, minHeight: 0 }}
            >
              <div className="cover" style={{ position: "absolute", inset: 0 }}>
                <header className="cover__logos">
                  <StoryLogos inverted hoverable={false} />
                </header>

                <div className="cover__content blur-sm">
                  <h1 className="cover__title">{copy.cover.title}</h1>
                  <p className="cover__subtitle">{copy.cover.subtitle}</p>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="cover__share"
                    aria-label={copy.share.ariaLabel}
                  >
                    <Share2 size={18} />
                  </button>
                </div>
              </div>
            </div>

            <div className="absolute inset-0 z-30 flex items-center justify-center">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 animate-bounce rounded-full bg-white [animation-delay:-0.3s]" />
                <div className="h-2 w-2 animate-bounce rounded-full bg-white [animation-delay:-0.15s]" />
                <div className="h-2 w-2 animate-bounce rounded-full bg-white" />
              </div>
            </div>
          </div>
        )}
      </PreloadReadyContext.Provider>
    </MapReadyContext.Provider>
  );
}
