import type { MetadataRoute } from "next";
import { seriesList, seriesPath } from "@/data/photos";
import { SITE_URL } from "@/data/site";

// The look pages stay out of the sitemap while they are prototypes
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...seriesList.map((s) => seriesPath(s.id))].map((path) => ({ url: new URL(path, SITE_URL).toString() }));
}
