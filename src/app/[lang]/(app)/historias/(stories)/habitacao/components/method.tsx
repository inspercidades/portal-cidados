"use client";

import type { HabitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { useStoryCopy } from "@/i18n/story-copy";

import { Prose } from "./story-bits";

export default function Method() {
  const copy = useStoryCopy<HabitacaoCopy>();
  return <Prose title={copy.method.title} paragraphs={copy.method.paragraphs} />;
}
