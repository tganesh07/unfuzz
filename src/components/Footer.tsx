import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import { TOOL_CATEGORIES } from "@/tools/commandPalette";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-inner">
        <div className="footer-note">
          <span className="footer-brand">{SITE_CONFIG.name}</span>
          <span>Everything runs locally in your browser.</span>
        </div>

        <div className="footer-links" aria-label="Footer navigation">
          {TOOL_CATEGORIES.map((category) => (
            <Link key={category.id} href={`/#${category.id}`}>
              {category.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
