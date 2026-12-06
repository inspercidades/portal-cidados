"use client";

import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { useStoryCopy } from "@/i18n/story-copy";

import { legendForView, viewForCityStep } from "./map/map-config";
import { legendFor, OdMap } from "./map/od-map";
import { useMapReady } from "./preload-wrapper";
import { ScrollCard } from "./story-bits";
import { useScrollSteps } from "./use-scroll-steps";

export default function CityMapSection() {
  const copy = useStoryCopy<HabitacaoCopy>();
  const signalReady = useMapReady();
  const { setRef, active } = useScrollSteps(copy.city.cards.length);
  const view = viewForCityStep(active);
  const legend = legendFor(legendForView(view), copy.map);

  return (
    <section className="relative">
      <div className="sticky top-0 z-0 h-screen w-full overflow-hidden">
        <div className="relative h-full w-full overflow-hidden">
          <OdMap
            view={view}
            title={copy.map.views[view]}
            source={copy.map.sourceCity}
            legend={legend}
            showLegend={copy.map.showLegend}
            hideLegend={copy.map.hideLegend}
            onReady={signalReady}
          />
        </div>
      </div>
      <div className="pointer-events-none relative z-10 -mt-[100vh]">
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
