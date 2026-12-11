import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  CpuIcon,
  LockIcon,
  ShieldIcon,
  ToolIcon,
} from "@/components/Icons";
import { buildCanonicalUrl, SITE_CONFIG } from "@/config/site";
import { TOOLS } from "@/tools/registry";

export const metadata: Metadata = {
  title: `${SITE_CONFIG.name} — Client-Side SQL, JSON, XML, URL & Diff Developer Tools`,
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
            Precision formatting &amp; encoding,{" "}
            <span className="hero-title-accent">kept strictly local.</span>
          </h1>
          <p className="hero-subtitle">
            Unfuzz is a focused browser workbench for SQL, JSON, XML, URLs, and
            auto-formatted code diffs. Every keystroke is parsed, validated, and
            formatted inside your tab—your payloads never leave your machine.
          </p>
        </div>
      </section>

      <section className="directory-section" aria-labelledby="tools-heading">
        <div className="container">
          <div className="section-header">
            <h2 id="tools-heading" className="section-title">
              Developer Workbench
            </h2>
            <span className="section-count">{TOOLS.length} tools</span>
          </div>

          <div className="tools-grid">
            {TOOLS.map((tool) => (
              <Link
                key={tool.slug}
                href={`/${tool.slug}/`}
                className="tool-card"
              >
                <div className="tool-card-top">
                  <span className="tool-card-icon">
                    <ToolIcon slug={tool.slug} />
                  </span>
                  <span className="tool-card-badge">{tool.badge}</span>
                </div>

                <div className="tool-card-body">
                  <h3 className="tool-card-title">{tool.name}</h3>
                  <p className="tool-card-tagline">{tool.tagline}</p>
                  <ul className="tool-card-features">
                    {tool.features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                </div>

                <div className="tool-card-footer">
                  <span className="tool-card-route">/{tool.slug}/</span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    Open tool
                    <ArrowRightIcon />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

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
                  sensitive queries and payloads stay in memory on your device.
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
                  SQL formatting, JSON validation, DOMParser XML checks, and URL
                  transforms execute synchronously in your browser runtime.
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
