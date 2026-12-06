import { notFound } from "next/navigation";

import { StoryJsonLd } from "@/components/story-json-ld";
import { hasLocale } from "@/i18n/config";
import { chrome } from "@/i18n/messages/chrome";
import { habitacaoCopy } from "@/i18n/messages/stories/habitacao";
import { getStoryMeta } from "@/i18n/messages/story-meta";
import { metadataFor } from "@/i18n/metadata";
import { StoryCopyProvider } from "@/i18n/story-copy";
import { isHabitacaoStoryEnabled } from "@/lib/features";

import { ContinueScrollingHint } from "../../desigualdades-em-saude-sp/components/continue-scrolling-hint";
import { ScrollProgressBar } from "../../ilhas-de-calor/components/scroll-progress-bar";
import { ScrollToTopIcon } from "../../ilhas-de-calor/components/scroll-to-top-icon";
import CityMapSection from "../components/city-map-section";
import Closing from "../components/closing";
import Conclusion from "../components/conclusion";
import Footer from "../components/footer";
import Intro from "../components/intro";
import Method from "../components/method";
import { PreloadWrapper } from "../components/preload-wrapper";
import ScenariosMapSection from "../components/scenarios-map-section";
import { imagesToPreload, videosToPreload } from "../constants";

const path = "/historias/habitacao/narrativa";
const image = "/assets/viz5/habitacao.png";

type PageProps = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { lang } = await params;
  const locale = lang === "en" ? "en" : "pt";
  const meta = getStoryMeta(locale, "habitacao");
  return metadataFor(params, {
    ...meta,
    path,
    image,
    type: "article",
  });
}

export default async function HabitacaoPage({ params }: PageProps) {
  if (!isHabitacaoStoryEnabled()) notFound();

  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : "pt";
  const meta = getStoryMeta(locale, "habitacao");
  const labels = chrome[locale];

  return (
    <>
      <StoryJsonLd
        lang={locale}
        homeLabel={labels.common.home}
        storiesLabel={labels.storiesIndex.breadcrumb}
        title={meta.title}
        description={meta.description}
        path={path}
        image={image}
      />
      <StoryCopyProvider copy={habitacaoCopy[locale]}>
        <PreloadWrapper
          imageSources={imagesToPreload}
          videoSources={videosToPreload}
        >
          <div className="bg-white!">
            <ScrollProgressBar barColor="#012a4a" />
            <Intro />
            <CityMapSection />
            <Method />
            <ScenariosMapSection />
            <Conclusion />
            <Closing />
            <Footer />
            <ScrollToTopIcon />
            <ContinueScrollingHint />
          </div>
        </PreloadWrapper>
      </StoryCopyProvider>
    </>
  );
}
