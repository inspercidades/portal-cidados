"use client";

import { Share2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef } from "react";

import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { useStoryCopy } from "@/i18n/story-copy";
import { StoryLogos } from "../../../components/story-logos";
import {
  buildVideo,
  coverStill,
  coverVideo,
  neighborhoodImage,
  trainVideo,
} from "../constants";
import { RichText, ScrollCard } from "./story-bits";
import { useScrollSteps } from "./use-scroll-steps";

const BACKGROUNDS = [
  { type: "video" as const, src: coverVideo },
  { type: "image" as const, src: neighborhoodImage },
  { type: "image" as const, src: coverStill },
  { type: "video" as const, src: trainVideo },
  { type: "video" as const, src: buildVideo },
];

const BACKGROUND_BY_STEP = [0, 0, 1, 2, 3, 4];

function SceneVideo({
  src,
  active,
  className,
}: {
  src: string;
  active: boolean;
  className: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (active) {
      video.currentTime = 0;
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [active]);

  return <video ref={ref} src={src} muted playsInline className={className} />;
}

export default function Intro() {
  const copy = useStoryCopy<HabitacaoCopy>();
  const { setRef, active } = useScrollSteps(1 + 1 + copy.intro.cards.length);
  const backgroundIndex =
    BACKGROUND_BY_STEP[Math.min(active, BACKGROUND_BY_STEP.length - 1)];

  const handleShare = async () => {
    const shareData = {
      title: copy.intro.shareTitle,
      text: copy.intro.shareText,
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert(copy.intro.shareCopied);
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        console.error("Erro ao compartilhar:", error);
      }
    }
  };

  return (
    <>
      <section className="relative">
        <div className="sticky top-0 z-0 h-screen w-full overflow-hidden">
          <div className="relative h-full w-full overflow-hidden">
            {BACKGROUNDS.map((background, index) => {
              const visible = backgroundIndex === index;
              if (background.type === "video") {
                return (
                  <SceneVideo
                    key={background.src}
                    src={background.src}
                    active={visible}
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                      visible ? "opacity-100" : "opacity-0"
                    }`}
                  />
                );
              }
              return (
                <Image
                  key={background.src}
                  src={background.src}
                  alt=""
                  fill
                  sizes="100vw"
                  className={`object-cover transition-opacity duration-700 ${
                    visible ? "opacity-100" : "opacity-0"
                  }`}
                />
              );
            })}
            <div
              aria-hidden
              className={`absolute inset-0 bg-white/80 backdrop-blur-sm transition-opacity duration-700 ${
                active === 0 ? "opacity-100" : "opacity-0"
              }`}
            />
          </div>
        </div>

        <div className="relative z-10 -mt-[100vh]">
          <div
            ref={setRef(0)}
            className={`flex h-screen flex-col items-center justify-center px-6 font-sans transition-opacity duration-500 md:px-12 lg:px-24 ${
              active === 0 ? "opacity-100" : "opacity-0"
            }`}
          >
            <div className="absolute top-16 right-0 left-0 flex justify-center px-6">
              <StoryLogos />
            </div>
            <div className="flex max-w-4xl flex-col items-center text-center sm:px-4 md:pt-[20vh] min-[1360px]:max-w-none">
              <h1 className="text-[23px] font-bold leading-[44px] text-[#3F3F3F] lg:text-[33px] lg:leading-[48px]">
                <span className="block min-[1360px]:whitespace-nowrap">
                  {copy.intro.titleLine1}
                </span>
                <span className="block">{copy.intro.titleLine2}</span>
              </h1>
              <p className="mt-4 text-base text-[#414042]">
                {copy.intro.authors}
                <br />
                {copy.intro.published}
              </p>
              <button
                type="button"
                onClick={handleShare}
                className="mt-6 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#3A3434] bg-transparent text-[#333333] shadow-lg transition-all duration-300 hover:bg-[#f0f0f0]/20"
                aria-label={copy.intro.shareAria}
              >
                <Share2 size={18} />
              </button>
            </div>
          </div>

          <div ref={setRef(1)} aria-hidden className="h-screen" />

          {copy.intro.cards.map((card, index) => (
            <ScrollCard
              key={card.slice(0, 24)}
              cardRef={setRef(index + 2)}
              active={active === index + 2}
            >
              <RichText text={card} />
            </ScrollCard>
          ))}

          <div aria-hidden className="h-[40vh]" />
        </div>
      </section>

      <section className="bg-white! px-6 py-24">
        <div className="mx-auto max-w-lg space-y-5 font-inter text-sm leading-relaxed text-[#171717]">
          {copy.intro.budget.map((paragraph) => (
            <p key={paragraph.slice(0, 24)}>{paragraph}</p>
          ))}
          <p className="font-semibold">{copy.intro.budgetQuestion}</p>
          <p>
            <RichText text={copy.intro.budgetBody} />
          </p>
          <p className="font-bold">{copy.intro.budgetClose}</p>
        </div>
      </section>
    </>
  );
}
