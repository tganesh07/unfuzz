"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  filterToolsForPalette,
  isEditableTarget,
  KEYBOARD_SHORTCUTS,
  OPEN_PALETTE_EVENT,
  OPEN_SHORTCUTS_EVENT,
} from "@/tools/commandPalette";
import { MoonIcon, SearchIcon, SunIcon, ToolIcon } from "./Icons";
import { useTheme } from "./ThemeProvider";

interface PaletteItem {
  id: string;
  label: string;
  subtitle: string;
  badge: string;
  kind: "tool" | "action";
  href?: string;
  slug?: Parameters<typeof ToolIcon>[0]["slug"];
  onSelect: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const { theme, toggleTheme } = useTheme();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);

  const closeAll = useCallback(() => {
    setPaletteOpen(false);
    setShortcutsOpen(false);
    setQuery("");
    setSelectedIndex(0);
  }, []);

  const openPalette = useCallback(() => {
    setShortcutsOpen(false);
    setQuery("");
    setSelectedIndex(0);
    setPaletteOpen(true);
  }, []);

  const openShortcuts = useCallback(() => {
    setPaletteOpen(false);
    setShortcutsOpen(true);
  }, []);

  useEffect(() => {
    if (paletteOpen) {
      const id = setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
      return () => clearTimeout(id);
    }
  }, [paletteOpen]);

  useEffect(() => {
    const handleOpenPalette = () => openPalette();
    const handleOpenShortcuts = () => openShortcuts();

    const handleKeyDown = (event: KeyboardEvent) => {
      const keyLower = event.key.toLowerCase();

      // Cmd/Ctrl + K toggles the Quick Switcher globally (even inside CodeMirror)
      if ((event.metaKey || event.ctrlKey) && !event.altKey && keyLower === "k") {
        event.preventDefault();
        setShortcutsOpen(false);
        setPaletteOpen((prev) => {
          if (!prev) {
            setQuery("");
            setSelectedIndex(0);
          }
          return !prev;
        });
        return;
      }

      // Cmd/Ctrl + Shift + L toggles Dark / Light theme
      if (
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey &&
        !event.altKey &&
        keyLower === "l"
      ) {
        event.preventDefault();
        toggleTheme();
        return;
      }

      // Alt + H navigates Home
      if (
        event.altKey &&
        !event.metaKey &&
        !event.ctrlKey &&
        keyLower === "h"
      ) {
        event.preventDefault();
        closeAll();
        router.push("/");
        return;
      }

      // Escape closes active overlay
      if (event.key === "Escape") {
        if (paletteOpen || shortcutsOpen) {
          event.preventDefault();
          closeAll();
        }
        return;
      }

      // '?' opens shortcuts modal when not typing in an input/editor
      if (
        event.key === "?" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !paletteOpen &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };

    window.addEventListener(OPEN_PALETTE_EVENT, handleOpenPalette);
    window.addEventListener(OPEN_SHORTCUTS_EVENT, handleOpenShortcuts);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener(OPEN_PALETTE_EVENT, handleOpenPalette);
      window.removeEventListener(OPEN_SHORTCUTS_EVENT, handleOpenShortcuts);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeAll, openPalette, openShortcuts, paletteOpen, router, shortcutsOpen, toggleTheme]);

  const items: PaletteItem[] = useMemo(() => {
    const matchedTools = filterToolsForPalette(query);
    const toolItems: PaletteItem[] = matchedTools.map((tool) => ({
      id: `tool-${tool.slug}`,
      label: tool.name,
      subtitle: tool.tagline,
      badge: tool.badge,
      kind: "tool",
      href: `/${tool.slug}/`,
      slug: tool.slug,
      onSelect: () => {
        closeAll();
        router.push(`/${tool.slug}/`);
      },
    }));

    const q = query.trim().toLowerCase();
    const actionItems: PaletteItem[] = [];

    if (!q || "home directory all tools".includes(q)) {
      actionItems.push({
        id: "action-home",
        label: "Home Directory",
        subtitle: "Browse all Unfuzz developer tools by section",
        badge: "Alt+H",
        kind: "action",
        onSelect: () => {
          closeAll();
          router.push("/");
        },
      });
    }

    if (!q || "theme dark light mode appearance".includes(q)) {
      actionItems.push({
        id: "action-theme",
        label:
          theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
        subtitle: "Toggle between Warm Obsidian and Porcelain light theme",
        badge: "⌘⇧L",
        kind: "action",
        onSelect: () => {
          toggleTheme();
          closeAll();
        },
      });
    }

    if (!q || "keyboard shortcuts help keys".includes(q)) {
      actionItems.push({
        id: "action-shortcuts",
        label: "Keyboard Shortcuts",
        subtitle: "View all global navigation and modal shortcuts",
        badge: "?",
        kind: "action",
        onSelect: () => {
          openShortcuts();
        },
      });
    }

    return [...toolItems, ...actionItems];
  }, [closeAll, openShortcuts, query, router, theme, toggleTheme]);

  const safeIndex =
    items.length === 0 ? 0 : Math.min(selectedIndex, items.length - 1);

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((prev) =>
        items.length === 0 ? 0 : (prev + 1) % items.length,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((prev) =>
        items.length === 0 ? 0 : (prev - 1 + items.length) % items.length,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      items[safeIndex]?.onSelect();
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeAll();
    }
  };

  if (!paletteOpen && !shortcutsOpen) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          closeAll();
        }
      }}
    >
      {paletteOpen ? (
        <div
          className="palette-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="Quick Tool Switcher"
        >
          <div className="palette-search-row">
            <SearchIcon className="palette-search-icon" />
            <input
              ref={inputRef}
              type="text"
              className="palette-search-input"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="Jump to any tool (sql, json, jwt, cron, uuid, diff, hash...)"
              aria-label="Search Unfuzz tools"
              spellCheck={false}
            />
            <kbd className="kbd-chip">Esc</kbd>
          </div>

          <div className="palette-results" role="listbox">
            {items.length === 0 ? (
              <div className="palette-empty">
                No matching tools for &ldquo;{query}&rdquo;.
              </div>
            ) : (
              items.map((item, idx) => {
                const isSelected = idx === safeIndex;
                const isCurrent =
                  item.href !== undefined &&
                  (pathname === item.href ||
                    pathname === item.href.replace(/\/$/, ""));
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className="palette-item"
                    data-selected={isSelected ? "true" : "false"}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={item.onSelect}
                  >
                    <span className="palette-item-icon">
                      {item.slug ? (
                        <ToolIcon slug={item.slug} width={16} height={16} />
                      ) : item.id === "action-theme" ? (
                        theme === "dark" ? (
                          <SunIcon width={16} height={16} />
                        ) : (
                          <MoonIcon width={16} height={16} />
                        )
                      ) : (
                        <SearchIcon width={15} height={15} />
                      )}
                    </span>
                    <span className="palette-item-copy">
                      <span className="palette-item-title">
                        {item.label}
                        {isCurrent ? (
                          <span className="palette-current-tag">Current</span>
                        ) : null}
                      </span>
                      <span className="palette-item-sub">{item.subtitle}</span>
                    </span>
                    <span className="pane-badge">{item.badge}</span>
                  </button>
                );
              })
            )}
          </div>

          <div className="palette-footer">
            <span>
              <kbd className="kbd-chip">↑</kbd> <kbd className="kbd-chip">↓</kbd>{" "}
              navigate · <kbd className="kbd-chip">Enter</kbd> open
            </span>
            <span>
              Press <kbd className="kbd-chip">?</kbd> for all shortcuts
            </span>
          </div>
        </div>
      ) : null}

      {shortcutsOpen ? (
        <div
          className="palette-dialog shortcuts-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard Shortcuts"
        >
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-title">Keyboard Shortcuts</span>
              <span className="pane-badge">Unfuzz</span>
            </div>
            <button type="button" className="btn" onClick={closeAll}>
              Close
            </button>
          </div>
          <div className="shortcuts-list">
            {KEYBOARD_SHORTCUTS.map((sc) => (
              <div key={sc.description} className="shortcut-row">
                <span className="shortcut-desc">{sc.description}</span>
                <span className="shortcut-keys">
                  {sc.keys.map((k) => (
                    <kbd key={k} className="kbd-chip">
                      {k}
                    </kbd>
                  ))}
                </span>
              </div>
            ))}
          </div>
          <div className="palette-footer">
            <span>Single-key shortcuts pause automatically while typing in editors</span>
            <kbd className="kbd-chip">Esc</kbd>
          </div>
        </div>
      ) : null}
    </div>
  );
}
