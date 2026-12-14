import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CompareWorkbench } from "@/components/CompareWorkbench";
import { CronWorkbench } from "@/components/CronWorkbench";
import { GeneratorsWorkbench } from "@/components/GeneratorsWorkbench";
import { HashWorkbench } from "@/components/HashWorkbench";
import { ToolIcon } from "@/components/Icons";
import { JwtWorkbench } from "@/components/JwtWorkbench";
import { RegexWorkbench } from "@/components/RegexWorkbench";
import { TextToolsWorkbench } from "@/components/TextToolsWorkbench";
import { TimestampWorkbench } from "@/components/TimestampWorkbench";
import { ToolWorkbench } from "@/components/ToolWorkbench";
import { buildCanonicalUrl, SITE_CONFIG } from "@/config/site";
import { getToolBySlug, TOOL_SLUGS, TOOLS } from "@/tools/registry";

export const dynamicParams = false;

interface ToolPageProps {
  params: Promise<{ tool: string }>;
}

export function generateStaticParams(): Array<{ tool: string }> {
  return TOOL_SLUGS.map((slug) => ({ tool: slug }));
}

export async function generateMetadata({
  params,
}: ToolPageProps): Promise<Metadata> {
  const { tool: slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool) {
    return {
      title: "Tool Not Found",
    };
  }

  const canonical = buildCanonicalUrl(`/${tool.slug}/`);

  return {
    title: tool.seoTitle,
    description: tool.seoDescription,
    keywords: [...tool.keywords],
    alternates: {
      canonical,
    },
    openGraph: {
      type: "website",
      siteName: SITE_CONFIG.name,
      title: `${tool.seoTitle} | ${SITE_CONFIG.name}`,
      description: tool.seoDescription,
      url: canonical,
    },
    twitter: {
      card: "summary",
      title: `${tool.seoTitle} | ${SITE_CONFIG.name}`,
      description: tool.seoDescription,
    },
  };
}

export default async function ToolPage({ params }: ToolPageProps) {
  const { tool: slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool) {
    notFound();
  }

  const siblingTools = TOOLS.filter((candidate) => candidate.slug !== tool.slug);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${tool.name} — ${SITE_CONFIG.name}`,
    url: buildCanonicalUrl(`/${tool.slug}/`),
    description: tool.seoDescription,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  return (
    <div className="tool-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <div className="container">
        <div className="tool-header">
          <h1 className="tool-title">{tool.name}</h1>
        </div>

        {tool.slug === "string-compare" ? (
          <CompareWorkbench />
        ) : tool.slug === "jwt-decoder" ? (
          <JwtWorkbench />
        ) : tool.slug === "regex-tester" ? (
          <RegexWorkbench />
        ) : tool.slug === "hash-generator" ? (
          <HashWorkbench />
        ) : tool.slug === "timestamp" ? (
          <TimestampWorkbench />
        ) : tool.slug === "cron-parser" ? (
          <CronWorkbench />
        ) : tool.slug === "text-tools" ? (
          <TextToolsWorkbench />
        ) : tool.slug === "generators" ? (
          <GeneratorsWorkbench />
        ) : (
          <ToolWorkbench slug={tool.slug} />
        )}

        <div className="tool-details-grid">
          <section className="detail-card" aria-labelledby="capabilities-heading">
            <h2 id="capabilities-heading">Key Capabilities</h2>
            <ul className="detail-list">
              {tool.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
              <li>
                100% client-side execution with no network requests or stored
                payloads
              </li>
            </ul>
          </section>

          <section className="detail-card" aria-labelledby="more-tools-heading">
            <h2 id="more-tools-heading">More Unfuzz Tools</h2>
            <div className="sibling-tools">
              {siblingTools.map((sibling) => (
                <Link
                  key={sibling.slug}
                  href={`/${sibling.slug}/`}
                  className="sibling-pill"
                >
                  <ToolIcon slug={sibling.slug} width={15} height={15} />
                  <span>{sibling.name}</span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
