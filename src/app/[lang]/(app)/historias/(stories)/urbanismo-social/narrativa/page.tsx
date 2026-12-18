import { notFound } from "next/navigation";

import { StoryJsonLd } from "@/components/story-json-ld";
import { hasLocale } from "@/i18n/config";
import { chrome } from "@/i18n/messages/chrome";
import { urbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { getStoryMeta } from "@/i18n/messages/story-meta";
import { metadataFor } from "@/i18n/metadata";
import { StoryCopyProvider } from "@/i18n/story-copy";
import { isUrbanismoSocialStoryEnabled } from "@/lib/features";

import NarrativaClient from "../components/narrativa-client";

const path = "/historias/urbanismo-social/narrativa";
const image = "/assets/medellin/02.webp";

type PageProps = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { lang } = await params;
  const locale = lang === "en" ? "en" : "pt";
  const meta = getStoryMeta(locale, "urbanismo-social");
  return metadataFor(params, {
    ...meta,
    path,
    image,
    type: "article",
  });
}

export default async function UrbanismoSocialNarrativaPage({
  params,
}: PageProps) {
  if (!isUrbanismoSocialStoryEnabled()) notFound();

  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : "pt";
  const meta = getStoryMeta(locale, "urbanismo-social");
  const labels = chrome[locale];

  return (
    <>
      {/* Antes do hydrate: impede o browser de restaurar o scroll no rodapé. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `try{history.scrollRestoration="manual";scrollTo(0,0)}catch(e){}`,
        }}
      />
      <StoryJsonLd
        lang={locale}
        homeLabel={labels.common.home}
        storiesLabel={labels.storiesIndex.breadcrumb}
        title={meta.title}
        description={meta.description}
        path={path}
        image={image}
      />
      <StoryCopyProvider copy={urbanismoSocialCopy[locale]}>
        <NarrativaClient />
      </StoryCopyProvider>
    </>
  );
}
