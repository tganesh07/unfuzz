import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import { TOOLS } from "@/tools/registry";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-inner">
        <div>
          <strong>{SITE_CONFIG.name}</strong> · 100% client-side execution ·
          Zero backend, zero tracking, zero payload storage.
        </div>

        <div className="footer-links" aria-label="Footer navigation">
          <Link href="/">Directory</Link>
          {TOOLS.map((tool) => (
            <Link key={tool.slug} href={`/${tool.slug}/`}>
              {tool.shortName}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
