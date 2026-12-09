import type { MetadataRoute } from "next";
import { buildCanonicalUrl } from "@/config/site";
import { TOOLS } from "@/tools/registry";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const homeEntry: MetadataRoute.Sitemap[number] = {
    url: buildCanonicalUrl("/"),
    lastModified,
    changeFrequency: "weekly",
    priority: 1,
  };

  const toolEntries: MetadataRoute.Sitemap = TOOLS.map((tool) => ({
    url: buildCanonicalUrl(`/${tool.slug}/`),
    lastModified,
    changeFrequency: "monthly",
    priority: 0.9,
  }));

  return [homeEntry, ...toolEntries];
}
