"use client";

import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { useStoryCopy } from "@/i18n/story-copy";

import { closingVideo } from "../constants";
import { ScrollCard } from "./story-bits";
import { useScrollSteps } from "./use-scroll-steps";

export default function Closing() {
  const copy = useStoryCopy<HabitacaoCopy>();
  const { setRef, active } = useScrollSteps(copy.closing.paragraphs.length);

  return (
    <section className="relative">
      <div className="sticky top-0 z-0 h-screen w-full overflow-hidden">
        <div className="relative h-full w-full overflow-hidden">
          <video
            autoPlay
            loop
            muted
            playsInline
            src={closingVideo}
            className="h-full w-full object-cover"
          />
        </div>
      </div>
      <div className="relative z-10 -mt-[100vh]">
        {copy.closing.paragraphs.map((paragraph, index) => (
          <ScrollCard
            key={paragraph.slice(0, 32)}
            cardRef={setRef(index)}
            active={active === index}
          >
            <p>{paragraph}</p>
          </ScrollCard>
        ))}
        <div aria-hidden className="h-[40vh]" />
      </div>
    </section>
  );
}
