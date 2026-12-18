"use client";

import { Share2 } from "lucide-react";
import { useEffect } from "react";

import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";
import { StoryLogos } from "../../../components/story-logos";

/** Fração da altura da tela rolada até o véu sumir por completo. */
const FADE_DISTANCE = 0.7;

/**
 * Capa: logos no topo e título / subtítulo centralizados. O fundo é o mapa
 * em preto e branco sob um véu escuro; `--capa` some com o scroll.
 */
export function Cover() {
  const copy = useStoryCopy<UrbanismoSocialCopy>();

  useEffect(() => {
    const root =
      document.querySelector<HTMLElement>(".urbanismo-social") ??
      document.documentElement;

    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = Math.min(
        window.scrollY / (window.innerHeight * FADE_DISTANCE),
        1,
      );
      root.style.setProperty("--capa", String(1 - progress));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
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
    <section className="cover" data-chapter="cover">
      <div className="cover__scrim" />

      <header className="cover__logos">
        <StoryLogos inverted />
      </header>

      <div className="cover__content">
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

      <div className="cover__hint" aria-hidden="true">
        <span className="cover__arrow" />
      </div>
    </section>
  );
}
