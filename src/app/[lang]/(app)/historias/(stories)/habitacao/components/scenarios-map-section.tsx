"use client";

import { Fragment, useRef } from "react";

import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { useStoryCopy } from "@/i18n/story-copy";

import { CountUp } from "./count-up";
import {
  BUILDING_VIEWS,
  LINHA6_PROGRESS_VIEWS,
  legendForView,
  TRAIN_SCRUB_VH,
  viewForScenarioStep,
} from "./map/map-config";
import { legendFor, OdMap, type OdMapHandle } from "./map/od-map";
import { RichText, ScrollCard } from "./story-bits";
import { useScrollSteps, useScrubBetween } from "./use-scroll-steps";

type ScenarioCardCopy = HabitacaoCopy["scenarios"]["cards"][number];

/** Card the train leaves from; it arrives at the next card. */
const TRAIN_FROM_CARD = 1;
/** Card the new buildings start rising at; they finish at the next card. */
const BUILDINGS_FROM_CARD = 6;

/**
 * Empty scroll after a card, in vh. Cards are one screen tall, so centre to
 * centre of adjacent cards is 100vh; the train runway adds the rest of
 * TRAIN_SCRUB_VH. The 60vh gaps separate the intro, the metro and the
 * densification blocks.
 */
const GAP_AFTER_VH: Record<number, number> = {
  0: 60,
  [TRAIN_FROM_CARD]: Math.max(0, TRAIN_SCRUB_VH - 100),
  5: 60,
};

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
  const legend = legendFor(
    legendForView(view),
    copy.map,
    LINHA6_PROGRESS_VIEWS.includes(view),
  );

  useScrubBetween(refs, TRAIN_FROM_CARD, TRAIN_FROM_CARD + 1, (progress) => {
    mapRef.current?.setTrainProgress(progress);
  });
  useScrubBetween(
    refs,
    BUILDINGS_FROM_CARD,
    BUILDINGS_FROM_CARD + 1,
    (progress) => {
      mapRef.current?.setBuildingsProgress(progress);
    },
  );

  return (
    <section className="relative">
      <div className="sticky top-0 z-0 h-screen w-full overflow-hidden">
        <div className="relative h-full w-full overflow-hidden">
          <OdMap
            ref={mapRef}
            view={view}
            withExtras
            title={copy.map.views[view]}
            source={copy.map.sourceScenarios}
            legend={legend}
            showLegend={copy.map.showLegend}
            hideLegend={copy.map.hideLegend}
            illustrationNote={
              BUILDING_VIEWS.includes(view) ? copy.map.buildingsNote : undefined
            }
          />
        </div>
      </div>
      <div className="pointer-events-none relative z-10 -mt-[100vh]">
        <div aria-hidden className="h-[70vh]" />
        {copy.scenarios.cards.map((card, index) => (
          <Fragment key={leadOf(card) ?? card.rest.slice(0, 32)}>
            <ScrollCard cardRef={setRef(index)} active={active === index}>
              <ScenarioCard card={card} active={active === index} />
            </ScrollCard>
            {GAP_AFTER_VH[index] ? (
              <div aria-hidden style={{ height: `${GAP_AFTER_VH[index]}vh` }} />
            ) : null}
          </Fragment>
        ))}
      </div>
    </section>
  );
}
