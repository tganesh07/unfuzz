"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  getCategorizedTools,
  OPEN_PALETTE_EVENT,
  PINNED_HEADER_SLUGS,
} from "@/tools/commandPalette";
import { TOOL_REGISTRY, TOOLS } from "@/tools/registry";
import { ChevronDownIcon, SearchIcon, ToolIcon } from "./Icons";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const pathname = usePathname() ?? "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const pinnedTools = useMemo(
    () => PINNED_HEADER_SLUGS.map((slug) => TOOL_REGISTRY[slug]),
    [],
  );
  const categories = useMemo(() => getCategorizedTools(), []);

  const isPinnedActive = pinnedTools.some(
    (t) => pathname === `/${t.slug}/` || pathname === `/${t.slug}`,
  );
  const isOtherToolActive =
    pathname !== "/" &&
    !isPinnedActive &&
    TOOLS.some((t) => pathname === `/${t.slug}/` || pathname === `/${t.slug}`);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  const handleOpenPalette = () => {
    setMenuOpen(false);
    window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
  };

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
          {pinnedTools.map((tool) => {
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

          <div className="tools-menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="nav-link nav-dropdown-trigger"
              data-active={menuOpen || isOtherToolActive ? "true" : "false"}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <span>All Tools ({TOOLS.length})</span>
              <ChevronDownIcon width={13} height={13} />
            </button>

            {menuOpen ? (
              <div className="tools-dropdown" role="menu">
                <div className="tools-dropdown-grid">
                  {categories.map((group) => (
                    <div key={group.id} className="tools-dropdown-group">
                      <span className="tools-dropdown-heading">
                        {group.label}
                      </span>
                      <div className="tools-dropdown-items">
                        {group.tools.map((tool) => {
                          const href = `/${tool.slug}/`;
                          const active =
                            pathname === href || pathname === `/${tool.slug}`;
                          return (
                            <Link
                              key={tool.slug}
                              href={href}
                              role="menuitem"
                              className="tools-dropdown-link"
                              data-active={active ? "true" : "false"}
                              onClick={() => setMenuOpen(false)}
                            >
                              <ToolIcon
                                slug={tool.slug}
                                width={15}
                                height={15}
                              />
                              <span className="tools-dropdown-name">
                                {tool.name}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="cmd-k-trigger"
            onClick={handleOpenPalette}
            aria-label="Open quick tool switcher (Cmd+K or Ctrl+K)"
            title="Quick tool switcher (⌘K / Ctrl+K)"
          >
            <SearchIcon width={14} height={14} />
            <span className="cmd-k-label">Search</span>
            <kbd className="kbd-chip">⌘K</kbd>
          </button>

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
