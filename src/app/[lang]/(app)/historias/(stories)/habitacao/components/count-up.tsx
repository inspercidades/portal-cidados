"use client";

import { useEffect, useMemo, useState } from "react";

import { brandColor } from "../constants";

function parseBig(value: string) {
  const match = value.match(/^([^\d]*)([\d.,]+)(.*)$/);
  if (!match) return { prefix: "", target: 0, decimals: 0, suffix: value, separator: "." };
  const number = match[2];
  const comma = number.includes(",");
  const decimals = comma
    ? (number.split(",")[1]?.length ?? 0)
    : number.includes(".")
      ? (number.split(".")[1]?.length ?? 0)
      : 0;
  const target = comma
    ? Number.parseFloat(number.replaceAll(".", "").replace(",", "."))
    : Number.parseFloat(number.replaceAll(",", ""));
  return {
    prefix: match[1],
    target,
    decimals,
    suffix: match[3],
    separator: comma ? "," : ".",
  };
}

export function CountUp({ value, active }: { value: string; active: boolean }) {
  const parsed = useMemo(() => parseBig(value), [value]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!active) {
      setCurrent(0);
      return;
    }
    const duration = 1000;
    let start: number | null = null;
    let frame = 0;
    const tick = (now: number) => {
      if (start === null) start = now;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      setCurrent(parsed.target * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, parsed.target]);

  return (
    <span className="mb-2 block text-4xl font-bold tracking-tight tabular-nums" style={{ color: brandColor }}>
      {parsed.prefix}
      {current.toFixed(parsed.decimals).replace(".", parsed.separator)}
      {parsed.suffix}
    </span>
  );
}
