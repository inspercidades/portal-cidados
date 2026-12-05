"use client";

import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { useStoryCopy } from "@/i18n/story-copy";

import { legendForView, viewForCityStep } from "./map/map-config";
import { OdMap } from "./map/od-map";
import { useMapReady } from "./preload-wrapper";
import { ScrollCard } from "./story-bits";
import { useScrollSteps } from "./use-scroll-steps";

export default function CityMapSection() {
  const copy = useStoryCopy<HabitacaoCopy>();
  const signalReady = useMapReady();
  const { setRef, active } = useScrollSteps(copy.city.cards.length);
  const view = viewForCityStep(active);
  const legendKey = legendForView(view);
  const legend =
    legendKey === "mora"
      ? copy.map.legendMora
      : legendKey === "trab"
        ? copy.map.legendTrab
        : null;

  return (
    <section className="relative">
      <div className="sticky top-0 z-0 h-screen w-full overflow-hidden">
        <div className="relative h-full w-full overflow-hidden">
          <OdMap
            view={view}
            title={copy.map.views[view]}
            source={copy.map.source}
            legend={legend}
            onReady={signalReady}
          />
        </div>
      </div>
      <div className="relative z-10 -mt-[100vh]">
        <div aria-hidden className="h-screen" />
        {copy.city.cards.map((card, index) => (
          <ScrollCard
            key={card.lead}
            cardRef={setRef(index)}
            active={active === index}
          >
            <p>
              <strong className="font-semibold">{card.lead}</strong> {card.rest}
            </p>
          </ScrollCard>
        ))}
        <div aria-hidden className="h-[60vh]" />
      </div>
    </section>
  );
}
