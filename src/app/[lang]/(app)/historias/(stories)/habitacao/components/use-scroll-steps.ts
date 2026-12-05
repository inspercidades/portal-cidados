"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

gsap.registerPlugin(ScrollTrigger);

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
    let triggers: ScrollTrigger[] = [];

    const create = () => {
      for (const trigger of triggers) trigger.kill();
      triggers = [];
      for (let index = 0; index < count; index++) {
        const node = refs.current[index];
        if (!node) continue;
        triggers.push(
          ScrollTrigger.create({
            trigger: node,
            start: "top center",
            end: "bottom center",
            onEnter: () => setActive(index),
            onEnterBack: () => setActive(index),
          }),
        );
      }
      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        const current = [...triggers].reverse().find((trigger) => trigger.isActive);
        if (current) {
          const index = triggers.indexOf(current);
          if (index >= 0) setActive(index);
        }
      });
    };

    const frame = requestAnimationFrame(create);
    window.addEventListener("resize", create);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", create);
      for (const trigger of triggers) trigger.kill();
    };
  }, [count]);

  return { refs, setRef, active };
}

export function useScrubBetween(
  refs: RefObject<Array<HTMLDivElement | null>>,
  fromIndex: number,
  toIndex: number,
  onProgress: (progress: number) => void,
) {
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  useLayoutEffect(() => {
    let trigger: ScrollTrigger | null = null;

    const create = () => {
      trigger?.kill();
      const from = refs.current[fromIndex];
      const to = refs.current[toIndex];
      if (!from || !to) return;
      trigger = ScrollTrigger.create({
        trigger: from,
        start: "center center",
        endTrigger: to,
        end: "center center",
        scrub: true,
        onUpdate: (self) => onProgressRef.current(self.progress),
      });
    };

    const frame = requestAnimationFrame(create);
    window.addEventListener("resize", create);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", create);
      trigger?.kill();
    };
  }, [fromIndex, refs, toIndex]);
}
