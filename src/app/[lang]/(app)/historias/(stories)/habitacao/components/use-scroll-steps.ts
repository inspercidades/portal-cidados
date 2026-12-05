"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { activeIndexAt } from "./map/motion";

gsap.registerPlugin(ScrollTrigger);

/**
 * Active card = the last card whose top has crossed the middle of the
 * viewport. It is recomputed from the scroll position on every update, so a
 * long jump (scroll-to-top, a fling, a reload mid-page) always lands on the
 * right card in both directions. Toggling on enter/leave callbacks instead
 * depended on the order ScrollTrigger fired them after a jump.
 */
export function useScrollSteps(count: number) {
  const refs = useRef<Array<HTMLDivElement | null>>([]);
  const [active, setActive] = useState(0);

  const setRef = useCallback(
    (index: number) => (node: HTMLDivElement | null) => {
      refs.current[index] = node;
    },
    [],
  );

  useLayoutEffect(() => {
    const first = refs.current[0];
    const last = refs.current[count - 1];
    if (!first || !last) return;

    let tops: number[] = [];
    const measure = () => {
      const scrollY = window.scrollY;
      tops = refs.current
        .slice(0, count)
        .map((node) =>
          node ? node.getBoundingClientRect().top + scrollY : Infinity,
        );
    };
    const update = () => {
      setActive(activeIndexAt(tops, window.scrollY + window.innerHeight / 2));
    };

    const trigger = ScrollTrigger.create({
      trigger: first,
      start: "top bottom",
      endTrigger: last,
      end: "bottom top",
      onRefresh: () => {
        measure();
        update();
      },
      onUpdate: update,
      onToggle: update,
    });
    measure();
    update();

    return () => trigger.kill();
  }, [count]);

  return { refs, setRef, active };
}

/**
 * Progress 0..1 from the centre of card `fromIndex` reaching the middle of
 * the viewport to the centre of card `toIndex` reaching it.
 */
export function useScrubBetween(
  refs: RefObject<Array<HTMLDivElement | null>>,
  fromIndex: number,
  toIndex: number,
  onProgress: (progress: number) => void,
) {
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  useLayoutEffect(() => {
    const from = refs.current[fromIndex];
    const to = refs.current[toIndex];
    if (!from || !to) return;
    const trigger = ScrollTrigger.create({
      trigger: from,
      start: "center center",
      endTrigger: to,
      end: "center center",
      onUpdate: (self) => onProgressRef.current(self.progress),
      onRefresh: (self) => onProgressRef.current(self.progress),
    });
    return () => trigger.kill();
  }, [fromIndex, refs, toIndex]);
}
