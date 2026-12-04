import { CollaboratorsSection } from "@/components/CollaboratorsSection";
import { DataToKnowledge } from "@/components/data-to-knowledge";
import { Header } from "@/components/Header";
import { PageJsonLd } from "@/components/page-json-ld";
import { hasLocale } from "@/i18n/config";
import { chrome } from "@/i18n/messages/chrome";
import { metadataFor } from "@/i18n/metadata";

type PageProps = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { lang } = await params;
  const locale = lang === "en" ? "en" : "pt";
  const copy = chrome[locale].about;
  return metadataFor(params, {
    path: "/sobre",
    title: copy.metaTitle,
    description: copy.metaDescription,
    keywords: ["sobre", "about", "Insper", "Arq.Futuro"],
  });
}

export default async function Sobre({ params }: PageProps) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : "pt";
  const copy = chrome[locale];

  return (
    <div className="min-h-screen bg-background pb-20">
      <PageJsonLd
        locale={locale}
        breadcrumbs={[
          { name: copy.common.home, path: "/" },
          { name: copy.about.breadcrumb, path: "/sobre" },
        ]}
      />
      <Header />
      <div className="mx-auto pt-48">
        <div className="flex items-left flex-col justify-between gap-4 px-4 pb-16 md:px-8 lg:flex-row lg:items-center lg:px-12">
          <h1 className="mb-1 max-w-[800px] font-gt-ultra-fine text-2xl font-bold leading-tight text-foreground md:text-4xl">
            {copy.about.headline}
          </h1>
          <div className="w-full lg:max-w-[28rem]">
            <DataToKnowledge labels={copy.about.steps} />
          </div>
        </div>
      </div>
      <CollaboratorsSection />
    </div>
  );
}
