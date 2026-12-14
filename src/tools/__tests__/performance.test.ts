import { describe, expect, it } from "vitest";
import {
  AUTO_COLLAPSE_DIFF_LINES,
  getCompareDebounceMs,
  getFormatDebounceMs,
  isLargePayload,
  LARGE_PAYLOAD_THRESHOLD,
  shouldAutoCollapseDiff,
} from "../performance";

describe("performance thresholds & adaptive debounce", () => {
  it("keeps small formatter payloads synchronous and scales delay smoothly", () => {
    expect(getFormatDebounceMs(0)).toBe(0);
    expect(getFormatDebounceMs(1)).toBe(0);
    expect(getFormatDebounceMs(7_999)).toBe(0);
    expect(getFormatDebounceMs(8_000)).toBe(150);
    expect(getFormatDebounceMs(49_999)).toBe(150);
    expect(getFormatDebounceMs(50_000)).toBe(300);
    expect(getFormatDebounceMs(199_999)).toBe(300);
    expect(getFormatDebounceMs(200_000)).toBe(450);
    expect(getFormatDebounceMs(1_000_000)).toBe(450);
  });

  it("uses protective debounce thresholds for two-sided Compare workloads", () => {
    expect(getCompareDebounceMs(0)).toBe(0);
    expect(getCompareDebounceMs(3_999)).toBe(0);
    expect(getCompareDebounceMs(4_000)).toBe(180);
    expect(getCompareDebounceMs(29_999)).toBe(180);
    expect(getCompareDebounceMs(30_000)).toBe(320);
    expect(getCompareDebounceMs(149_999)).toBe(320);
    expect(getCompareDebounceMs(150_000)).toBe(480);
  });

  it("flags large payloads for manual execution above 500 KB", () => {
    expect(isLargePayload(0)).toBe(false);
    expect(isLargePayload(LARGE_PAYLOAD_THRESHOLD - 1)).toBe(false);
    expect(isLargePayload(LARGE_PAYLOAD_THRESHOLD)).toBe(true);
    expect(isLargePayload(2_000_000)).toBe(true);
  });

  it("auto-collapses unchanged diff lines above 300 rows unless overridden", () => {
    expect(shouldAutoCollapseDiff(100, false, null)).toBe(false);
    expect(shouldAutoCollapseDiff(AUTO_COLLAPSE_DIFF_LINES, false, null)).toBe(
      false,
    );
    expect(
      shouldAutoCollapseDiff(AUTO_COLLAPSE_DIFF_LINES + 1, false, null),
    ).toBe(true);

    // Identical diffs never collapse
    expect(shouldAutoCollapseDiff(1_000, true, null)).toBe(false);
    expect(shouldAutoCollapseDiff(1_000, true, true)).toBe(false);

    // Explicit user toggles always take precedence
    expect(shouldAutoCollapseDiff(500, false, false)).toBe(false);
    expect(shouldAutoCollapseDiff(20, false, true)).toBe(true);
  });
});
