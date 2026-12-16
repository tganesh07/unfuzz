import type { Metadata } from "next";
import { HomeDirectory } from "@/components/HomeDirectory";
import { CpuIcon, LockIcon, ShieldIcon } from "@/components/Icons";
import { buildCanonicalUrl, SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  title: `${SITE_CONFIG.name} — Client-Side Formatting, Conversion & Security Developer Workbench`,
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
        <div className="container">
          <span className="hero-eyebrow">
            100% Client-Side · Zero Backend · Zero Tracking
          </span>
          <h1 className="hero-title">
            Precision developer tools,{" "}
            <span className="hero-title-accent">kept strictly local.</span>
          </h1>
          <p className="hero-subtitle">
            Unfuzz is a focused browser workbench for formatting, converting,
            security inspection, and everyday debugging. Every keystroke runs
            inside your tab—your payloads never leave your machine.
          </p>
        </div>
      </section>

      <HomeDirectory />

      <section className="privacy-section" aria-labelledby="privacy-heading">
        <div className="container">
          <div className="privacy-panel">
            <div className="privacy-panel-header">
              <div>
                <h2 id="privacy-heading" className="privacy-panel-title">
                  Privacy by Architecture
                </h2>
                <p className="privacy-panel-subtitle">
                  Built as a static export with zero server endpoints, so
                  sensitive queries, tokens, and payloads stay strictly in
                  memory on your device.
                </p>
              </div>
            </div>

            <div className="privacy-grid">
              <article className="privacy-item">
                <div className="privacy-item-icon">
                  <CpuIcon />
                </div>
                <h3>100% In-Browser Execution</h3>
                <p>
                  Formatting, diffing, cryptographic hashing, JWT decoding, and
                  regex evaluation execute locally inside your browser runtime.
                </p>
              </article>

              <article className="privacy-item">
                <div className="privacy-item-icon">
                  <ShieldIcon />
                </div>
                <h3>Zero Backend &amp; Zero Tracking</h3>
                <p>
                  No API calls, no analytics scripts, no third-party CDNs, and
                  no ad pixels. Inspect the Network tab—nothing leaves your tab.
                </p>
              </article>

              <article className="privacy-item">
                <div className="privacy-item-icon">
                  <LockIcon />
                </div>
                <h3>Zero Payload Storage</h3>
                <p>
                  Your input and output text are never written to localStorage,
                  sessionStorage, cookies, or IndexedDB. Close the tab and
                  everything vanishes.
                </p>
              </article>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
