"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getCategorizedTools,
  getCategoryForPathname,
  OPEN_PALETTE_EVENT,
  type ToolCategoryId,
} from "@/tools/commandPalette";
import {
  ChevronDownIcon,
  CloseIcon,
  MenuIcon,
  SearchIcon,
  ToolIcon,
} from "./Icons";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const pathname = usePathname() ?? "/";
  const [openCategory, setOpenCategory] = useState<ToolCategoryId | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedByHoverAtRef = useRef<number>(0);

  const categories = useMemo(() => getCategorizedTools(), []);
  const activeCategory = useMemo(
    () => getCategoryForPathname(pathname),
    [pathname],
  );

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setOpenCategory(null);
      closeTimerRef.current = null;
    }, 120);
  }, [clearCloseTimer]);

  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  useEffect(() => {
    if (!openCategory && !drawerOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        openCategory &&
        navRef.current &&
        !navRef.current.contains(event.target as Node)
      ) {
        setOpenCategory(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenCategory(null);
        setDrawerOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [drawerOpen, openCategory]);

  const handleOpenPalette = () => {
    setOpenCategory(null);
    setDrawerOpen(false);
    window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
  };

  return (
    <>
      <header className="site-header">
        <div className="container site-header-inner">
          <div className="header-brand-group">
            <button
              type="button"
              className="mobile-menu-trigger"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open tool navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="mobile-tools-drawer"
            >
              <MenuIcon />
            </button>

            <Link
              href="/"
              className="brand-link"
              aria-label="Unfuzz Home"
              onClick={() => {
                setOpenCategory(null);
                setDrawerOpen(false);
              }}
            >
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
          </div>

          <nav
            ref={navRef}
            className="header-nav"
            aria-label="Developer tool categories"
          >
            {categories.map((group) => {
              const isOpen = openCategory === group.id;
              const isCurrentSection = activeCategory === group.id;
              const isWide = group.tools.length > 6;

              return (
                <div
                  key={group.id}
                  className="cat-menu-item"
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") {
                      clearCloseTimer();
                      if (openCategory !== group.id) {
                        openedByHoverAtRef.current = Date.now();
                      }
                      setOpenCategory(group.id);
                    }
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType === "mouse") {
                      scheduleClose();
                    }
                  }}
                >
                  <button
                    type="button"
                    className="nav-link nav-dropdown-trigger"
                    data-active={isOpen || isCurrentSection ? "true" : "false"}
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    onClick={() => {
                      clearCloseTimer();
                      // Prevent immediate close if pointerEnter just opened it
                      if (
                        isOpen &&
                        Date.now() - openedByHoverAtRef.current < 220
                      ) {
                        return;
                      }
                      setOpenCategory((prev) =>
                        prev === group.id ? null : group.id,
                      );
                    }}
                  >
                    <span>{group.label}</span>
                    <ChevronDownIcon
                      width={13}
                      height={13}
                      className="nav-chevron"
                      data-open={isOpen ? "true" : "false"}
                    />
                  </button>

                  {isOpen ? (
                    <div
                      className="cat-dropdown"
                      data-wide={isWide ? "true" : "false"}
                      role="menu"
                      aria-label={`${group.label} tools`}
                    >
                      <div className="cat-dropdown-header">
                        <span className="cat-dropdown-title">
                          {group.label}
                        </span>
                        <span className="cat-dropdown-desc">
                          {group.description}
                        </span>
                      </div>
                      <div className="cat-dropdown-list">
                        {group.tools.map((tool) => {
                          const href = `/${tool.slug}/`;
                          const active =
                            pathname === href || pathname === `/${tool.slug}`;
                          return (
                            <Link
                              key={tool.slug}
                              href={href}
                              role="menuitem"
                              className="cat-dropdown-link"
                              data-active={active ? "true" : "false"}
                              onClick={() => setOpenCategory(null)}
                            >
                              <span className="cat-dropdown-icon">
                                <ToolIcon
                                  slug={tool.slug}
                                  width={16}
                                  height={16}
                                />
                              </span>
                              <span className="cat-dropdown-copy">
                                <span className="cat-dropdown-name">
                                  {tool.name}
                                </span>
                                <span className="cat-dropdown-badge">
                                  {tool.badge}
                                </span>
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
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

      {drawerOpen ? (
        <div
          className="nav-drawer-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setDrawerOpen(false);
            }
          }}
        >
          <aside
            id="mobile-tools-drawer"
            className="nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Developer tools navigation"
          >
            <div className="nav-drawer-head">
              <Link
                href="/"
                className="brand-link"
                onClick={() => setDrawerOpen(false)}
              >
                <span className="brand-logo-wrap" aria-hidden="true">
                  <Image
                    src="/brand/unfuzz-mark-dark.png"
                    alt=""
                    width={26}
                    height={26}
                    className="brand-logo-img brand-logo-dark"
                  />
                  <Image
                    src="/brand/unfuzz-mark-light.png"
                    alt=""
                    width={26}
                    height={26}
                    className="brand-logo-img brand-logo-light"
                  />
                </span>
                <span className="brand-wordmark">UNFUZZ</span>
              </Link>
              <button
                type="button"
                className="nav-drawer-close"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="nav-drawer-body">
              {categories.map((group) => (
                <div key={group.id} className="nav-drawer-section">
                  <span className="nav-drawer-heading">{group.label}</span>
                  <div className="nav-drawer-links">
                    {group.tools.map((tool) => {
                      const href = `/${tool.slug}/`;
                      const active =
                        pathname === href || pathname === `/${tool.slug}`;
                      return (
                        <Link
                          key={tool.slug}
                          href={href}
                          className="nav-drawer-link"
                          data-active={active ? "true" : "false"}
                          onClick={() => setDrawerOpen(false)}
                        >
                          <ToolIcon slug={tool.slug} width={16} height={16} />
                          <span>{tool.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
