"use client";

import { Linkedin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FreeMode } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { ExternalLink } from "@/components/external-link";
import { chrome } from "@/i18n/messages/chrome";
import { localeHref } from "@/i18n/routing";
import { useLocale } from "@/i18n/use-locale";
import { getCollaborators } from "@/lib/data/collaborators";

import "swiper/css";
import "swiper/css/free-mode";

export function CollaboratorsSection() {
  const lang = useLocale();
  const copy = chrome[lang].about;
  const collaborators = getCollaborators().map((person) => ({
    ...person,
    function:
      copy.roles[person.function as keyof typeof copy.roles] ?? person.function,
  }));

  return (
    <>
      <section className="mx-auto bg-background py-0 pb-16">
        <div className="mx-auto">
          <section
            className="cursor-grab touch-pan-x select-none overflow-x-hidden px-4 pb-4 md:px-8 lg:px-12"
            aria-label={copy.carousel}
          >
            <Swiper
              slidesPerView="auto"
              spaceBetween={8}
              freeMode={true}
              grabCursor={false}
              modules={[FreeMode]}
              className="!overflow-visible"
            >
              {collaborators.map((collaborator) => (
                <SwiperSlide
                  key={collaborator.id}
                  className="group relative !w-[250px]"
                >
                  <div className="relative mb-4 h-[350px] w-[250px] overflow-hidden bg-border">
                    <Image
                      src={collaborator.image}
                      alt={collaborator.name}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      style={{ pointerEvents: "none", userSelect: "none" }}
                      draggable={false}
                    />
                  </div>

                  <div className="text-left">
                    <div className="mb-1 flex items-center gap-2">
                      <h3 className="font-inter text-md font-bold leading-tight text-foreground">
                        {collaborator.name}
                      </h3>
                      <ExternalLink
                        href={collaborator.linkedin}
                        aria-label={`${copy.linkedin} ${collaborator.name}`}
                        className="swiper-no-swiping text-foreground/50 transition-colors duration-300 hover:text-foreground"
                        onPointerDown={(event) => event.stopPropagation()}
                      >
                        <Linkedin
                          className="size-4"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      </ExternalLink>
                    </div>
                    <p className="mb-5 font-inter text-sm font-normal text-foreground/50">
                      {collaborator.function}
                    </p>
                    <p className="font-inter text-sm font-normal text-foreground/50">
                      {collaborator.email}
                    </p>
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>
          </section>

          {/* What We Do Section */}
          <section className="mt-24 font-gt-ultra-fine px-4 md:px-8 lg:px-12">
            <div className="flex flex-col lg:flex-row lg:items-start lg:gap-16">
              <div className="lg:w-1/2">
                <h2 className="mb-8 font-gt-ultra-fine text-[1.75rem] font-bold leading-[2rem] text-foreground md:text-[2.25rem] md:leading-[2.25rem]">
                  {copy.whatWeDo}
                </h2>
              </div>

              <div className="lg:w-1/2 space-y-6">
                <div className="border-b border-border pb-4">
                  <h3 className="text-lg font-bold text-foreground mb-2">
                    <Link
                      href={localeHref(lang, "/historias")}
                      className="hover:underline underline-offset-4"
                    >
                      {copy.storiesTitle}
                    </Link>
                  </h3>
                  <p className="text-foreground/50 leading-relaxed">
                    {copy.storiesBody}
                  </p>
                </div>

                <div className="border-b border-border pb-4">
                  <h3 className="text-lg font-bold text-foreground mb-2">
                    <Link
                      href={localeHref(lang, "/catalogo-de-dados")}
                      className="hover:underline underline-offset-4"
                    >
                      {copy.catalogTitle}
                    </Link>
                  </h3>
                  <p className="text-foreground/50 leading-relaxed">
                    {copy.catalogBody}
                  </p>
                </div>

                <div className="pb-6">
                  <h3 className="text-lg font-bold text-foreground mb-2">
                    <Link
                      href={localeHref(lang, "/mapas")}
                      className="hover:underline underline-offset-4"
                    >
                      {copy.mapsTitle}
                    </Link>
                  </h3>
                  <p className="text-foreground/50 leading-relaxed">
                    {copy.mapsBody}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </section>
      {/* Pesquisadores Section */}
      <section className="mt-16">
        <div className="flex flex-col lg:flex-row lg:items-start lg:gap-16 px-4 md:px-8 lg:px-12">
          {/* Section Title */}
          <div className="lg:w-1/2">
            <h2 className="font-gt-ultra-fine text-[1.75rem] font-bold leading-[2rem] text-foreground md:text-[2.25rem] md:leading-[2.25rem]">
              {copy.featured}
            </h2>
            <p className="text-sm text-foreground/50 font-gt-ultra-fine mb-10">
              {" "}
              {copy.researchers}
            </p>
          </div>

          {/* Quem teve suas histórias contadas */}
          <div className="lg:w-1/2 space-y-8">
            {/* Research Project 1 */}
            <div className="border-b border-border pb-6">
              <h3 className="text-lg font-bold text-foreground font-gt-ultra-fine mb-3 flex items-center gap-2">
                <Link
                  href={localeHref(lang, "/historias/desigualdades-em-saude-sp")}
                  className="hover:underline underline-offset-4"
                >
                  {copy.studyHealth}
                </Link>
              </h3>
              <p className="text-foreground/50 font-gt-ultra-fine">
                Paulo H. Nascimento Saldiva, Lígia Vizeu Barrozo, Cátia Martinez
                Minto, Sara Lopes de Moraes, Paulo Afonso de André
              </p>
            </div>

            {/* Research Project 2 */}
            <div className="border-b border-border pb-6">
              <h3 className="text-lg font-bold text-foreground font-gt-ultra-fine mb-3">
                <Link
                  href={localeHref(lang, "/historias/adensamento")}
                  className="hover:underline underline-offset-4"
                >
                  {copy.studyDensity}
                </Link>
              </h3>
              <p className="text-foreground/50 font-gt-ultra-fine">
                Gustavo Theil
              </p>
            </div>

            {/* Research Project 3 */}
            <div className="pb-6">
              <h3 className="text-lg font-bold text-foreground font-gt-ultra-fine mb-3">
                <Link
                  href={localeHref(lang, "/historias/ilhas-de-calor")}
                  className="hover:underline underline-offset-4"
                >
                  {copy.studyHeat}
                </Link>
              </h3>
              <p className="text-foreground/50 font-gt-ultra-fine">
                Carolina Dias, Luna Arouca, Rian de Queiroz, Shyrlei Rosendo,
                Otavio Ranzani, Carolina Hartmann Galeazzi, Fernando Bozza,
                Soraida Aguilar, Bianca de Lima Teixeira, Luis Carlos Soares da
                Costa, Marcela Santos de Melo, Maria Eduarda Souza Neves, Ygor
                Fabregas da Silva, Diana de Souza Beserra, Robert dos Santos da
                Silva
              </p>
            </div>
            <div className="pb-6">
              <h3 className="text-lg font-bold text-foreground font-gt-ultra-fine mb-3">
                <Link
                  href={localeHref(lang, "/historias/faixa-azul")}
                  className="hover:underline underline-offset-4"
                >
                  {copy.studyLane}
                </Link>
              </h3>
              <p className="text-foreground/50 font-gt-ultra-fine">
                Adriano Borges Costa, Adriano Dutra, Gustavo Theil, Júlio Mugnol
              </p>
            </div>
          </div>
        </div>
      </section>
      {/* Quem nos apoia com logo/imagem a direita do texto quem nos apoia*/}
      <section className="mt-16 mb-20 px-4 md:px-8 lg:px-12">
        <div className="flex flex-col lg:flex-row lg:items-start lg:gap-16">
          {/* Section Title */}
          <div className="lg:w-1/2">
            <h2 className="font-gt-ultra-fine text-[1.75rem] font-bold leading-[2rem] text-foreground md:text-[2.25rem] md:leading-[2.25rem]">
              {copy.supporters}
            </h2>
          </div>
          <div className="lg:w-1/2">
            <Image
              src="/insper_logo_2.png"
              alt={copy.supportersAlt}
              width={160}
              height={160}
              className="dark:invert"
            />
          </div>
        </div>
      </section>
    </>
  );
}
export default CollaboratorsSection;
