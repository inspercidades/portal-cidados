"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { chrome } from "@/i18n/messages/chrome";
import { useLocale } from "@/i18n/use-locale";

const EASE = [0.22, 1, 0.36, 1] as const;
const CHECK = "M4.25 9.25 L7.25 12.25 L13.75 5.75";

/** Quadrado de 16px. O fundo cresce e o visto se desenha; some ao desmarcar. */
function ExportCheck({
  id,
  checked,
  label,
  onChange,
}: {
  id: string;
  checked: boolean;
  label: string;
  onChange: (on: boolean) => void;
}) {
  const reduce = useReducedMotion();
  const fade = reduce
    ? { duration: 0 }
    : { duration: checked ? 0.12 : 0.16, ease: EASE };
  const spring = reduce
    ? { duration: 0 }
    : { type: "spring" as const, visualDuration: 0.26, bounce: 0 };

  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-center gap-2 text-sm text-foreground"
    >
      <span className="relative size-4 shrink-0">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer absolute inset-0 z-10 cursor-pointer opacity-0"
        />
        <span className="pointer-events-none absolute inset-0 rounded-[4px] border border-border bg-background text-primary-foreground transition-transform peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-active:scale-95">
          <motion.span
            aria-hidden
            className="absolute -inset-px rounded-[4px] bg-primary"
            initial={false}
            animate={{ opacity: checked ? 1 : 0, scale: checked ? 1 : 0.6 }}
            transition={{ scale: spring, opacity: fade }}
          />
          <svg
            viewBox="0 0 18 18"
            fill="none"
            className="absolute -inset-px size-4"
          >
            <title>{label}</title>
            <motion.path
              d={CHECK}
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={{
                pathLength: checked ? 1 : 0,
                opacity: checked ? 1 : 0,
              }}
              transition={{ pathLength: spring, opacity: fade }}
            />
          </svg>
        </span>
      </span>
      {label}
    </label>
  );
}

export interface ExportFields {
  title: string;
  subtitle: string;
  source: string;
  showSource: boolean;
  showLegend: boolean;
  showDate: boolean;
  showLogo: boolean;
}

export interface ExportDefaults {
  title: string;
  subtitle: string;
  source: string;
}

const FIELD =
  "h-10 w-full rounded-[8px] border border-border bg-background px-4 text-sm text-foreground outline-none focus:border-ring";

/**
 * Card da exportação. Os créditos do mapa não são uma caixa: entram sempre
 * na imagem. As demais caixas começam desmarcadas.
 */
export function ExportPanel({
  open,
  defaults,
  onDownload,
  onClose,
}: {
  open: boolean;
  defaults: ExportDefaults;
  onDownload: (format: "png" | "jpeg", fields: ExportFields) => Promise<void>;
  onClose: () => void;
}) {
  const copy = chrome[useLocale()].maps;
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState(defaults.title);
  const [subtitle, setSubtitle] = useState(defaults.subtitle);
  const [source, setSource] = useState(defaults.source);
  const [showSource, setShowSource] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [showDate, setShowDate] = useState(false);
  const [showLogo, setShowLogo] = useState(false);

  // Ao abrir, os textos partem do que está no mapa agora. As caixas ficam como a pessoa deixou.
  useEffect(() => {
    if (!open) return;
    setTitle(defaults.title);
    setSubtitle(defaults.subtitle);
    setSource(defaults.source);
  }, [open, defaults.title, defaults.subtitle, defaults.source]);

  const download = async (format: "png" | "jpeg") => {
    setBusy(true);
    try {
      await onDownload(format, {
        title,
        subtitle,
        source,
        showSource,
        showLegend,
        showDate,
        showLogo,
      });
      onClose();
    } catch {
      toast.error(copy.exportError);
    } finally {
      setBusy(false);
    }
  };

  const checks: {
    key: string;
    label: string;
    checked: boolean;
    set: (on: boolean) => void;
  }[] = [
    {
      key: "source",
      label: copy.exportSource,
      checked: showSource,
      set: setShowSource,
    },
    {
      key: "legend",
      label: copy.legend,
      checked: showLegend,
      set: setShowLegend,
    },
    { key: "date", label: copy.showDate, checked: showDate, set: setShowDate },
    { key: "logo", label: copy.showLogo, checked: showLogo, set: setShowLogo },
  ];

  return (
    <div className="w-full space-y-3 p-3 pb-1 md:w-[33rem]">
      <label className="block">
        <span className="mb-1 block text-xs text-muted-foreground">
          {copy.exportTitle}
        </span>
        <input
          data-dock-autofocus
          className={FIELD}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs text-muted-foreground">
          {copy.exportSubtitle}
        </span>
        <input
          className={FIELD}
          value={subtitle}
          onChange={(event) => setSubtitle(event.target.value)}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs text-muted-foreground">
          {copy.exportSource}
        </span>
        <input
          className={FIELD}
          value={source}
          onChange={(event) => setSource(event.target.value)}
        />
      </label>
      <fieldset>
        <legend className="mb-1 text-xs text-muted-foreground">
          {copy.showOnImage}
        </legend>
        <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:gap-x-5">
          {checks.map((item) => (
            <ExportCheck
              key={item.key}
              id={`export-${item.key}`}
              checked={item.checked}
              label={item.label}
              onChange={item.set}
            />
          ))}
        </div>
      </fieldset>
      <div className="grid gap-2 md:grid-cols-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void download("png")}
          className="h-10 cursor-pointer rounded-[8px] bg-accent text-sm text-foreground outline-none transition-colors hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait disabled:opacity-60"
        >
          {copy.downloadPng}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void download("jpeg")}
          className="h-10 cursor-pointer rounded-[8px] bg-accent text-sm text-foreground outline-none transition-colors hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait disabled:opacity-60"
        >
          {copy.downloadJpeg}
        </button>
      </div>
    </div>
  );
}
