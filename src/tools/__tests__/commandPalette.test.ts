import { describe, expect, it } from "vitest";
import {
  filterToolsForPalette,
  getCategorizedTools,
  PINNED_HEADER_SLUGS,
  TOOL_CATEGORIES,
} from "../commandPalette";
import { TOOL_SLUGS, TOOLS } from "../registry";

describe("command palette & navigation catalog", () => {
  it("assigns every registered tool to exactly one navigation category", () => {
    const categorizedSlugs = TOOL_CATEGORIES.flatMap((c) => c.slugs);
    expect(categorizedSlugs).toHaveLength(TOOLS.length);
    expect(new Set(categorizedSlugs).size).toBe(TOOLS.length);

    for (const slug of TOOL_SLUGS) {
      expect(categorizedSlugs).toContain(slug);
    }

    for (const pinned of PINNED_HEADER_SLUGS) {
      expect(TOOL_SLUGS).toContain(pinned);
    }

    const groups = getCategorizedTools();
    expect(groups.length).toBe(4);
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
