"use client";

import { useRef } from "react";

import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { useStoryCopy } from "@/i18n/story-copy";

import { CountUp } from "./count-up";
import { legendForView, viewForScenarioStep } from "./map/map-config";
import { OdMap, type OdMapHandle } from "./map/od-map";
import { RichText, ScrollCard } from "./story-bits";
import { useScrollSteps, useScrubBetween } from "./use-scroll-steps";

type ScenarioCardCopy = HabitacaoCopy["scenarios"]["cards"][number];

function leadOf(card: ScenarioCardCopy) {
  return "lead" in card ? card.lead : undefined;
}

function bigOf(card: ScenarioCardCopy) {
  return "big" in card ? card.big : undefined;
}

function ScenarioCard({
  card,
  active,
}: {
  card: ScenarioCardCopy;
  active: boolean;
}) {
  const lead = leadOf(card);
  const big = bigOf(card);
  return (
    <p>
      {big ? <CountUp value={big} active={active} /> : null}
      {lead ? (
        <>
          <strong className="font-semibold">{lead}</strong>{" "}
        </>
      ) : null}
      <RichText text={card.rest} />
    </p>
  );
}

export default function ScenariosMapSection() {
  const copy = useStoryCopy<HabitacaoCopy>();
  const mapRef = useRef<OdMapHandle>(null);
  const { refs, setRef, active } = useScrollSteps(copy.scenarios.cards.length);
  const view = viewForScenarioStep(active);
  const legendKey = legendForView(view);

  useScrubBetween(refs, 1, 2, (progress) => {
    mapRef.current?.setTrainProgress(progress);
  });
  useScrubBetween(refs, 6, 7, (progress) => {
    mapRef.current?.setBuildingsProgress(progress);
  });

  const groups = [
    copy.scenarios.cards.slice(0, 1),
    copy.scenarios.cards.slice(1, 6),
    copy.scenarios.cards.slice(6),
  ];
  let cursor = 0;

  return (
    <section className="relative">
      <div className="sticky top-0 z-0 h-screen w-full overflow-hidden">
        <div className="relative h-full w-full overflow-hidden">
          <OdMap
            ref={mapRef}
            view={view}
            withExtras
            title={copy.map.views[view]}
            source={copy.map.source}
            legend={
              legendKey === "mora"
                ? copy.map.legendMora
                : legendKey === "trab"
                  ? copy.map.legendTrab
                  : null
            }
          />
        </div>
      </div>
      <div className="relative z-10 -mt-[100vh]">
        <div aria-hidden className="h-[70vh]" />
        {groups.map((group, groupIndex) => {
          const block = (
            <div key={group[0]?.rest.slice(0, 24) ?? groupIndex}>
              {group.map((card) => {
                const index = cursor;
                cursor += 1;
                return (
                  <ScrollCard
                    key={leadOf(card) ?? card.rest.slice(0, 32)}
                    cardRef={setRef(index)}
                    active={active === index}
                  >
                    <ScenarioCard card={card} active={active === index} />
                  </ScrollCard>
                );
              })}
              {groupIndex < groups.length - 1 && (
                <div aria-hidden className="h-[60vh]" />
              )}
            </div>
          );
          return block;
        })}
      </div>
    </section>
  );
}
