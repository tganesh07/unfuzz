import { describe, expect, it } from "vitest";
import {
  filterToolsForPalette,
  getCategorizedTools,
  getCategoryForPathname,
  TOOL_CATEGORIES,
} from "../commandPalette";
import { TOOL_SLUGS, TOOLS } from "../registry";

describe("command palette & navigation catalog", () => {
  it("assigns every registered tool to exactly one of the 4 navigation sections", () => {
    expect(TOOL_CATEGORIES.map((c) => c.label)).toEqual([
      "Formatter",
      "Converter",
      "Security",
      "Utilities",
    ]);

    const categorizedSlugs = TOOL_CATEGORIES.flatMap((c) => c.slugs);
    expect(categorizedSlugs).toHaveLength(TOOLS.length);
    expect(new Set(categorizedSlugs).size).toBe(TOOLS.length);

    for (const slug of TOOL_SLUGS) {
      expect(categorizedSlugs).toContain(slug);
    }

    const groups = getCategorizedTools();
    expect(groups).toHaveLength(4);
    expect(getCategoryForPathname("/sql-formatter/")).toBe("formatter");
    expect(getCategoryForPathname("/base64/")).toBe("converter");
    expect(getCategoryForPathname("/jwt-decoder/")).toBe("security");
    expect(getCategoryForPathname("/cron-parser/")).toBe("utilities");
    expect(getCategoryForPathname("/")).toBeNull();
  });

  it("filters and ranks tools accurately by name, slug, and keywords", () => {
    expect(filterToolsForPalette("")).toHaveLength(TOOLS.length);

    const jwtResults = filterToolsForPalette("jwt");
    expect(jwtResults[0]?.slug).toBe("jwt-decoder");

    const sqlInResults = filterToolsForPalette("sql in");
    expect(sqlInResults.some((t) => t.slug === "text-tools")).toBe(true);

    const epochResults = filterToolsForPalette("epoch");
    expect(epochResults[0]?.slug).toBe("timestamp");

    const hmacResults = filterToolsForPalette("hmac");
    expect(hmacResults[0]?.slug).toBe("hash-generator");

    expect(filterToolsForPalette("nonexistent-xyz-tool")).toEqual([]);
  });
});
