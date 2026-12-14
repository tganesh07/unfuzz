import { describe, expect, it } from "vitest";
import {
  DEFAULT_REGEX_OPTIONS,
  normalizeRegexFlags,
  REGEX_PRESETS,
  REGEX_SAMPLE_INPUT,
  runRegexTest,
} from "../regex";

describe("runRegexTest", () => {
  it("matches default log preset with named capture groups and replacement", () => {
    const res = runRegexTest(REGEX_SAMPLE_INPUT, DEFAULT_REGEX_OPTIONS);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.matches).toHaveLength(3);
      expect(res.matches[0].namedGroups.level).toBe("INFO");
      expect(res.matches[0].namedGroups.service).toBe("sql-engine");
      expect(res.matches[2].namedGroups.level).toBe("ERROR");
      expect(res.replaced).toContain("[INFO] sql-engine ->");
      expect(res.segments.some((s) => s.isMatch)).toBe(true);
    }
  });

  it("handles empty pattern and single (non-global) matching cleanly", () => {
    const empty = runRegexTest("hello", {
      pattern: "",
      flags: "g",
      replacement: "",
    });
    expect(empty.ok && empty.matches).toEqual([]);

    const single = runRegexTest("cat cat cat", {
      pattern: "cat",
      flags: "",
      replacement: "dog",
    });
    expect(single.ok).toBe(true);
    if (single.ok) {
      expect(single.matches).toHaveLength(1);
      expect(single.replaced).toBe("dog cat cat");
    }
  });

  it("guards against infinite loops on zero-length matches", () => {
    const res = runRegexTest("abc", {
      pattern: "a*",
      flags: "g",
      replacement: "",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.matches.length).toBeGreaterThan(0);
      expect(res.matches.length).toBeLessThan(20);
    }
  });

  it("runs all built-in presets cleanly", () => {
    for (const preset of REGEX_PRESETS) {
      const res = runRegexTest(preset.sampleText, {
        pattern: preset.pattern,
        flags: preset.flags,
        replacement: preset.replacement,
      });
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.matches.length).toBeGreaterThan(0);
      }
    }
  });

  it("returns structured error on invalid regex syntax and normalizes flags", () => {
    const bad = runRegexTest("abc", {
      pattern: "[unclosed",
      flags: "g",
      replacement: "",
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.error.message.length).toBeGreaterThan(0);
    }

    expect(normalizeRegexFlags("ugigz")).toBe("giu");
  });
});
