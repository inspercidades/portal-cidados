"use client";

import dynamic from "next/dynamic";

import { ContinueScrollingHint } from "../../desigualdades-em-saude-sp/components/continue-scrolling-hint";
import { ScrollProgressBar } from "../../ilhas-de-calor/components/scroll-progress-bar";
import { ScrollToTopIcon } from "../../ilhas-de-calor/components/scroll-to-top-icon";
import { imagesToPreload } from "../constants";
import Footer from "./footer";
import { PreloadWrapper, useMapReady } from "./preload-wrapper";

const UrbanismoSocialStory = dynamic(() => import("./urbanismo-social-story"), {
  ssr: false,
});

function StoryWithMapReady() {
  const signalMapReady = useMapReady();
  return <UrbanismoSocialStory onMapReady={signalMapReady} />;
}

export default function NarrativaClient() {
  return (
    <PreloadWrapper imageSources={imagesToPreload}>
      <div className="bg-[#0e171d]!">
        <ScrollProgressBar barColor="#c00026" />
        <StoryWithMapReady />
        <Footer />
        <ScrollToTopIcon />
        <ContinueScrollingHint />
      </div>
    </PreloadWrapper>
  );
}
