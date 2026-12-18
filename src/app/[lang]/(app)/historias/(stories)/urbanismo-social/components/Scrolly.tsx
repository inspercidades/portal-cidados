"use client";

import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";

import type { Chapter } from "../config/chapters";
import { CHAPTERS } from "../config/chapters";
import { HomicideChart } from "./HomicideChart";
import { comDestaques } from "./rich-text";

type Props = {
  /** Capítulo ativo, para destacar o cartão que está conduzindo a câmera. */
  activeId: string;
};

type ChapterCopy = {
  title: string;
  body: string;
  photo?: { alt: string; credit: string; legenda?: string };
  espacoReservado?: string;
};

/**
 * A parte narrada sobre o mapa. Cada capítulo ocupa uma tela inteira de
 * rolagem — é esse espaço que dá tempo para o voo da câmera terminar.
 */
export function Scrolly({ activeId }: Props) {
  const copy = useStoryCopy<UrbanismoSocialCopy>();

  return (
    <section className="scrolly">
      {CHAPTERS.map((chapter) => {
        const chapterCopy = copy.chapters[
          chapter.id as keyof typeof copy.chapters
        ] as ChapterCopy | undefined;
        const classes = ["step"];
        if (chapter.split) classes.push("step--split");
        if (chapter.id === activeId) classes.push("step--on");

        if (chapter.semCartao) {
          return (
            <article
              key={chapter.id}
              data-chapter={chapter.id}
              className={[...classes, "step--sem-cartao"].join(" ")}
              aria-label={chapterCopy?.title ?? chapter.title}
            />
          );
        }

        return (
          <article
            key={chapter.id}
            data-chapter={chapter.id}
            className={classes.join(" ")}
          >
            {chapter.split ? (
              <div className="split__coluna">
                <Cartao chapter={chapter} chapterCopy={chapterCopy} />
              </div>
            ) : (
              <Cartao chapter={chapter} chapterCopy={chapterCopy} />
            )}
          </article>
        );
      })}
    </section>
  );
}

function Cartao({
  chapter,
  chapterCopy,
}: {
  chapter: Chapter;
  chapterCopy: ChapterCopy | undefined;
}) {
  const body = chapterCopy?.body ?? chapter.body;
  const photoSrc = chapter.photo?.src;
  const photoAlt = chapterCopy?.photo?.alt ?? chapter.photo?.alt ?? "";
  const photoLegenda = chapterCopy?.photo?.legenda ?? chapter.photo?.legenda;
  const aoLado = Boolean(photoSrc && chapter.photo && !chapter.photo.abaixo);

  return (
    <div
      className={`card${aoLado ? " card--foto" : ""}${chapter.figura ? " card--com-figura" : ""}`}
    >
      {aoLado && photoSrc && (
        <figure className="card__foto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoSrc} alt={photoAlt} loading="lazy" />
        </figure>
      )}
      <div className="card__texto">
        <p className="card__body">{comDestaques(body)}</p>
        {chapter.chart === "homicidios" && <HomicideChart />}
        {chapter.photo?.abaixo && photoSrc && (
          <figure className="card__foto-abaixo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoSrc} alt={photoAlt} loading="lazy" />
            {photoLegenda && <figcaption>{photoLegenda}</figcaption>}
          </figure>
        )}
      </div>
    </div>
  );
}
