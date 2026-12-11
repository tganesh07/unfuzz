"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TOOLS } from "@/tools/registry";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const pathname = usePathname() ?? "/";

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link href="/" className="brand-link" aria-label="Unfuzz Home">
          <span className="brand-logo-wrap" aria-hidden="true">
            <Image
              src="/brand/unfuzz-mark-dark.png"
              alt=""
              width={30}
              height={30}
              priority
              className="brand-logo-img brand-logo-dark"
            />
            <Image
              src="/brand/unfuzz-mark-light.png"
              alt=""
              width={30}
              height={30}
              priority
              className="brand-logo-img brand-logo-light"
            />
          </span>
          <span className="brand-wordmark">UNFUZZ</span>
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
