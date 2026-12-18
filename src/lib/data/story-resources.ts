import { getLayersForCatalogItem } from "@/app/[lang]/(app)/mapas/lib/city-layers";
import { localizeCatalog } from "@/i18n/catalog";
import type { Locale } from "@/i18n/config";
import { localizeCityLayers } from "@/i18n/layers";
import { chrome } from "@/i18n/messages/chrome";
import type { StorySlug } from "@/i18n/messages/story-meta";
import { getStoryOverview } from "@/i18n/messages/story-overview";

export type StoryLink = { title: string; href: string };

export type StoryLayer = StoryLink & { id: string };

/** Bases, camadas e scripts de uma história, lidos do catálogo pelos `datasetIds`. */
export function getStoryResources(locale: Locale, slug: StorySlug) {
  const { datasetIds, resourcePlaceholders } = getStoryOverview(locale, slug);
  const catalog = new Map(
    localizeCatalog(locale).map((item) => [item.id, item]),
  );
  const named = localizeCityLayers(locale);
  const datasets: StoryLink[] = [];
  const layers: StoryLayer[] = [];
  const scripts: StoryLink[] = [];
  const seenLayers = new Set<string>();
  const seenScripts = new Set<string>();

  for (const id of datasetIds) {
    const item = catalog.get(id);
    if (!item) continue;

    for (const dataset of item.dataset_info) {
      datasets.push({
        title: dataset.dataset_title,
        href: dataset.dataset_link,
      });
    }

    for (const href of item.githubLinks) {
      if (!href || seenScripts.has(href)) continue;
      seenScripts.add(href);
      const name = href.split("/").filter(Boolean).at(-1);
      scripts.push({ title: name ?? href, href });
    }

    for (const { city, layerIds } of getLayersForCatalogItem(id)) {
      const names = new Map(
        (named[city] ?? []).map((layer) => [layer.id, layer.name]),
      );
      for (const layerId of layerIds) {
        if (seenLayers.has(layerId)) continue;
        seenLayers.add(layerId);
        layers.push({
          id: layerId,
          title: names.get(layerId) ?? layerId,
          href: `/mapas?city=${encodeURIComponent(city)}&layers=${encodeURIComponent(layerId)}`,
        });
      }
    }
  }

  // Placeholders (ex.: história em construção) quando o catálogo ainda não alimenta a seção.
  if (!datasets.length && resourcePlaceholders?.datasets?.length) {
    datasets.push(...resourcePlaceholders.datasets);
  }
  if (!layers.length && resourcePlaceholders?.layers?.length) {
    layers.push(
      ...resourcePlaceholders.layers.map((layer, index) => ({
        id: `placeholder-${slug}-${index}`,
        title: layer.title,
        href: layer.href,
      })),
    );
  }
  if (!scripts.length && resourcePlaceholders?.scripts?.length) {
    scripts.push(...resourcePlaceholders.scripts);
  }

  return { datasets, layers, scripts };
}

/** Estudo, equipes e recursos que o rodapé da narrativa e a apresentação compartilham. */
export function getStoryFooterContent(locale: Locale, slug: StorySlug) {
  const detail = getStoryOverview(locale, slug);
  const resources = getStoryResources(locale, slug);
  const labels = chrome[locale].storyOverview;
  const teams = [
    detail.studyTeam.length
      ? { title: labels.studyTeam, members: detail.studyTeam }
      : null,
    detail.datavizTeam.length
      ? { title: labels.dataviz, members: detail.datavizTeam }
      : null,
  ].filter((team) => team !== null);

  return {
    studyDetail: detail.study
      ? {
          description: detail.study.title,
          descriptionHref: detail.study.url,
          extraLines: detail.study.lines,
        }
      : undefined,
    teams,
    databases: resources.datasets,
    georeferenced: resources.layers,
    scripts: resources.scripts,
  };
}
