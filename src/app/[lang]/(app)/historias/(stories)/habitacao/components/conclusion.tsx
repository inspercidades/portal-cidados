"use client";

import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { useStoryCopy } from "@/i18n/story-copy";

import { Prose } from "./story-bits";

export default function Conclusion() {
  const copy = useStoryCopy<HabitacaoCopy>();
  return (
    <Prose title={copy.conclusion.title} paragraphs={copy.conclusion.paragraphs} />
  );
}
