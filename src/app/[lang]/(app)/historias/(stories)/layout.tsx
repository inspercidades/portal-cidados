"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export default function HistoriasStoryPagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // As narrativas são desenhadas em claro. A ficha da história segue o tema.
  const narrative = pathname.includes("/narrativa");

  return (
    <div
      className={cn(
        "min-h-screen bg-background text-foreground",
        narrative && "force-light-theme",
      )}
    >
      {children}
    </div>
  );
}
