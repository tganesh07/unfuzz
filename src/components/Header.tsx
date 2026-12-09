"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TOOLS } from "@/tools/registry";
import { BrandLogoIcon } from "./Icons";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const pathname = usePathname() ?? "/";

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link href="/" className="brand-link" aria-label="Byte Beauty Home">
          <span className="brand-mark">
            <BrandLogoIcon />
          </span>
          <span className="brand-name">
            <span>Byte Beauty</span>
            <span className="brand-version">v1</span>
          </span>
        </Link>

        <nav className="header-nav" aria-label="Developer tools">
          {TOOLS.map((tool) => {
            const href = `/${tool.slug}/`;
            const isActive =
              pathname === href || pathname === `/${tool.slug}`;
            return (
              <Link
                key={tool.slug}
                href={href}
                className="nav-link"
                data-active={isActive ? "true" : "false"}
                aria-current={isActive ? "page" : undefined}
              >
                {tool.shortName}
              </Link>
            );
          })}
        </nav>

        <div className="header-actions">
          <span
            className="privacy-badge-header"
            title="All processing runs locally in your browser with zero server calls."
          >
            <span className="privacy-dot" aria-hidden="true" />
            <span>100% Local</span>
          </span>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
