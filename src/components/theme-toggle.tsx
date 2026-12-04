"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { flushSync } from "react-dom";
import { chrome } from "@/i18n/messages/chrome";
import { useLocale } from "@/i18n/use-locale";
import { cn } from "@/lib/utils";

type ViewTransitionHandle = {
  ready: Promise<void>;
  finished: Promise<void>;
};

/** O tema novo sobe de baixo para cima num corte reto. O botão fica fora desse corte e gira sol/lua como antes. Sem a API, só troca. */
function setThemeWithWipe(
  next: "light" | "dark",
  setTheme: (theme: string) => void,
  trigger: HTMLElement,
) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = (
    document as Document & {
      startViewTransition?: (callback: () => void) => ViewTransitionHandle;
    }
  ).startViewTransition;
  if (reduce || typeof start !== "function") {
    setTheme(next);
    return;
  }

  const root = document.documentElement;
  trigger.style.viewTransitionName = "theme-toggle";
  root.classList.add("theme-wipe");
  const transition = start.call(document, () => flushSync(() => setTheme(next)));
  transition.ready.catch(() => {});
  const done = () => {
    root.classList.remove("theme-wipe");
    trigger.style.viewTransitionName = "";
  };
  transition.finished.then(done, done);
}

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const label = chrome[useLocale()].theme.toggle;
  const next = resolvedTheme === "light" ? "dark" : "light";

  return (
    <button
      type="button"
      onClick={(event) => setThemeWithWipe(next, setTheme, event.currentTarget)}
      aria-label={label}
      title={label}
      className={cn(
        "theme-toggle relative inline-flex cursor-pointer text-gray-400 transition-colors duration-300 hover:text-foreground",
        className,
      )}
    >
      <Sun
        className="size-4 rotate-90 scale-0 transition-transform ease-in-out duration-500 dark:rotate-0 dark:scale-100"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <Moon
        className="absolute size-4 rotate-0 scale-100 transition-transform duration-500 ease-in-out dark:-rotate-90 dark:scale-0"
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </button>
  );
}
