import type { ReactNode } from "react";

export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|_[^_]+_)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**")) {
      return (
        <strong key={index} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("_") && part.endsWith("_")) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return <span key={index}>{part}</span>;
  });
}

export function ScrollCard({
  cardRef,
  active,
  children,
}: {
  cardRef: (node: HTMLDivElement | null) => void;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <div
      ref={cardRef}
      className="pointer-events-none relative z-[1] flex h-screen items-center justify-center px-6"
    >
      <div
        className={`max-w-sm bg-[#f4f4f5]/95 p-8 font-inter text-sm leading-relaxed text-[#171717] shadow-xl ring-1 ring-black/10 backdrop-blur-sm transition-opacity duration-500 ${
          active ? "opacity-100" : "opacity-30"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export function Prose({
  title,
  paragraphs,
}: {
  title?: string;
  paragraphs: readonly string[];
}) {
  return (
    <section className="bg-white! px-6 py-32">
      <div className="mx-auto max-w-lg font-inter text-[#171717]">
        {title && (
          <h2 className="mt-2 text-2xl font-bold tracking-tight">{title}</h2>
        )}
        <div
          className={
            title
              ? "mt-10 space-y-6 text-base leading-relaxed"
              : "space-y-6 text-base leading-relaxed"
          }
        >
          {paragraphs.map((paragraph, index) => (
            <p key={index}>
              <RichText text={paragraph} />
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
