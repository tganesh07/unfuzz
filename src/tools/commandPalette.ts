import { TOOL_REGISTRY, TOOLS } from "./registry";
import type { AnyToolDefinition, ToolSlug } from "./types";

export const OPEN_PALETTE_EVENT = "unfuzz-open-palette";
export const OPEN_SHORTCUTS_EVENT = "unfuzz-open-shortcuts";

export type ToolCategoryId =
  | "formatter"
  | "converter"
  | "security"
  | "utilities";

export interface ToolCategoryGroup {
  id: ToolCategoryId;
  label: string;
  description: string;
  slugs: ReadonlyArray<ToolSlug>;
}

export const TOOL_CATEGORIES: ReadonlyArray<ToolCategoryGroup> = [
  {
    id: "formatter",
    label: "Formatter",
    description: "Beautify, validate, and diff SQL, JSON, XML, and raw code.",
    slugs: [
      "sql-formatter",
      "json-formatter",
      "xml-formatter",
      "string-compare",
    ],
  },
  {
    id: "converter",
    label: "Converter",
    description:
      "Convert data formats, encode strings, and clean lists into queries.",
    slugs: ["json-converter", "text-tools", "url-encoder", "base64"],
  },
  {
    id: "security",
    label: "Security",
    description:
      "Decode tokens, compute cryptographic hashes, and generate CSPRNG secrets.",
    slugs: ["jwt-decoder", "hash-generator", "generators"],
  },
  {
    id: "utilities",
    label: "Utilities",
    description:
      "Test regexes, convert timestamps across timezones, and explain cron schedules.",
    slugs: ["regex-tester", "timestamp", "cron-parser"],
  },
];

export interface ShortcutDoc {
  keys: string[];
  description: string;
}

export const KEYBOARD_SHORTCUTS: ReadonlyArray<ShortcutDoc> = [
  { keys: ["⌘ / Ctrl", "K"], description: "Open quick tool switcher" },
  { keys: ["↑", "↓", "Enter"], description: "Navigate and open selected tool" },
  { keys: ["Esc"], description: "Close switcher, menu, or shortcuts modal" },
  { keys: ["⌘ / Ctrl", "Shift", "L"], description: "Toggle Dark / Light mode" },
  { keys: ["Alt", "H"], description: "Go to Home tool directory" },
  { keys: ["?"], description: "Show keyboard shortcuts help (outside editor)" },
];

export function filterToolsForPalette(query: string): AnyToolDefinition[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    return [...TOOLS];
  }

  const terms = trimmed.split(/\s+/).filter(Boolean);

  const scored: Array<{ tool: AnyToolDefinition; score: number }> = [];

  for (const tool of TOOLS) {
    const nameLower = tool.name.toLowerCase();
    const shortLower = tool.shortName.toLowerCase();
    const slugLower = tool.slug.toLowerCase();
    const badgeLower = tool.badge.toLowerCase();
    const taglineLower = tool.tagline.toLowerCase();
    const keywordsLower = tool.keywords.join(" ").toLowerCase();

    const haystack = `${nameLower} ${shortLower} ${slugLower} ${badgeLower} ${taglineLower} ${keywordsLower}`;
    if (!terms.every((term) => haystack.includes(term))) {
      continue;
    }

    let score = 0;
    for (const term of terms) {
      if (shortLower === term || slugLower === term) {
        score += 100;
      } else if (nameLower.startsWith(term) || shortLower.startsWith(term)) {
        score += 70;
      } else if (nameLower.includes(term) || slugLower.includes(term)) {
        score += 45;
      } else if (badgeLower.includes(term) || keywordsLower.includes(term)) {
        score += 25;
      } else {
        score += 10;
      }
    }

    scored.push({ tool, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.tool);
}

export interface CategorizedToolsGroup {
  id: ToolCategoryId;
  label: string;
  description: string;
  tools: AnyToolDefinition[];
}

export function getCategorizedTools(): CategorizedToolsGroup[] {
  return TOOL_CATEGORIES.map((category) => ({
    id: category.id,
    label: category.label,
    description: category.description,
    tools: category.slugs.map((slug) => TOOL_REGISTRY[slug]),
  }));
}

export function getCategoryForPathname(pathname: string): ToolCategoryId | null {
  const normalized = pathname.replace(/^\/+|\/+$/g, "");
  if (!normalized) {
    return null;
  }
  for (const category of TOOL_CATEGORIES) {
    if (category.slugs.includes(normalized as ToolSlug)) {
      return category.id;
    }
  }
  return null;
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") {
    return false;
  }
  const el = target as HTMLElement;
  const tag = el.tagName?.toUpperCase();
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }
  if (el.isContentEditable) {
    return true;
  }
  if (typeof el.closest === "function") {
    if (el.closest(".cm-editor") || el.closest('[contenteditable="true"]')) {
      return true;
    }
  }
  return false;
}
