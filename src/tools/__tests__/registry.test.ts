import { describe, expect, it } from "vitest";
import { buildCanonicalUrl, SITE_CONFIG } from "@/config/site";
import { formatBytes, measureText } from "../metrics";
import { getToolBySlug, isToolSlug, TOOL_SLUGS, TOOLS } from "../registry";

describe("tool registry & utilities", () => {
  it("registers all 14 tools with unique slugs and valid runners", () => {
    expect(TOOL_SLUGS).toEqual([
      "sql-formatter",
      "json-formatter",
      "xml-formatter",
      "url-encoder",
      "string-compare",
      "jwt-decoder",
      "base64",
      "json-converter",
      "regex-tester",
      "hash-generator",
      "timestamp",
      "cron-parser",
      "text-tools",
      "generators",
    ]);
    expect(TOOLS).toHaveLength(14);

    for (const tool of TOOLS) {
      expect(isToolSlug(tool.slug)).toBe(true);
      expect(getToolBySlug(tool.slug)?.name).toBe(tool.name);
      expect(tool.sampleInput.length).toBeGreaterThan(0);
      expect(tool.seoTitle.length).toBeGreaterThan(10);
      expect(tool.seoDescription.length).toBeGreaterThan(20);
    }

    expect(isToolSlug("unknown-tool")).toBe(false);
    expect(getToolBySlug("unknown-tool")).toBeUndefined();
  });

  it("measures lines, chars, and UTF-8 bytes accurately", () => {
    expect(measureText("")).toEqual({ lines: 0, chars: 0, bytes: 0 });
    expect(measureText("abc\ndef")).toEqual({ lines: 2, chars: 7, bytes: 7 });
    // Emoji is 2 UTF-16 code units (chars) and 4 UTF-8 bytes
    expect(measureText("🚀")).toEqual({ lines: 1, chars: 2, bytes: 4 });

    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(1024 * 1024 * 2)).toBe("2.00 MB");
  });

  it("builds normalized canonical URLs with trailing slashes", () => {
    expect(SITE_CONFIG.packageName).toBe("unfuzz");
    expect(buildCanonicalUrl("/")).toMatch(/\/$/);
    expect(buildCanonicalUrl("sql-formatter")).toMatch(/\/sql-formatter\/$/);
    expect(buildCanonicalUrl("/json-formatter/")).toMatch(/\/json-formatter\/$/);
  });
});
