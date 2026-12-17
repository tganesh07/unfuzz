import type { Metadata } from "next";
import { HomeDirectory } from "@/components/HomeDirectory";
import { buildCanonicalUrl, SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  title: `${SITE_CONFIG.name} — Clarity for your code.`,
  description: SITE_CONFIG.description,
  alternates: {
    canonical: buildCanonicalUrl("/"),
  },
};

export default function HomePage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_CONFIG.name,
    url: buildCanonicalUrl("/"),
    description: SITE_CONFIG.description,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <section className="home-hero">
        <div className="container home-hero-inner">
          <h1 className="hero-title">Clarity for your code.</h1>
          <p className="hero-subtitle">
            Format, convert, and inspect. Entirely in your browser.
          </p>
        </div>
      </section>

      <HomeDirectory />

      <section className="privacy-section" aria-label="Architecture principles">
        <div className="container">
          <div className="privacy-strip">
            <div className="privacy-point">
              <h2>In your browser.</h2>
              <p>Every parser, diff, and hash runs inside your tab.</p>
            </div>
            <div className="privacy-point">
              <h2>Zero tracking.</h2>
              <p>No servers, no telemetry, no third-party requests.</p>
            </div>
            <div className="privacy-point">
              <h2>Nothing stored.</h2>
              <p>Close the tab and your payloads disappear.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
