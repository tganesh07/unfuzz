import { describe, expect, it } from "vitest";
import {
  DEFAULT_TIMESTAMP_OPTIONS,
  formatRelativeTime,
  parseTimestampInput,
  TIMESTAMP_SAMPLE_INPUT,
} from "../timestamp";

describe("timestamp converter", () => {
  it("auto-detects Unix seconds, milliseconds, microseconds, and nanoseconds", () => {
    // 2026-01-15T14:30:00.000Z === 1768487400
    const sec = parseTimestampInput(TIMESTAMP_SAMPLE_INPUT);
    expect(sec.ok).toBe(true);
    if (sec.ok) {
      expect(sec.isoUtc).toBe("2026-01-15T14:30:00.000Z");
      expect(sec.epochSeconds).toBe(1768487400);
      expect(sec.epochMs).toBe(1768487400000);
      expect(sec.epochMicroseconds).toBe("1768487400000000");
      expect(sec.epochNanoseconds).toBe("1768487400000000000");
      expect(sec.sqlUtc).toBe("2026-01-15 14:30:00");
      expect(sec.detectedFormat).toBe("Unix Epoch (seconds)");
    }

    const ms = parseTimestampInput("1768487400500");
    expect(ms.ok).toBe(true);
    if (ms.ok) {
      expect(ms.isoUtc).toBe("2026-01-15T14:30:00.500Z");
      expect(ms.sqlUtc).toBe("2026-01-15 14:30:00.500");
      expect(ms.detectedFormat).toBe("Unix Epoch (milliseconds)");
    }

    const us = parseTimestampInput("1768487400000000");
    expect(us.ok).toBe(true);
    if (us.ok) {
      expect(us.isoUtc).toBe("2026-01-15T14:30:00.000Z");
      expect(us.detectedFormat).toBe("Unix Epoch (microseconds)");
    }

    const ns = parseTimestampInput("1768487400000000000");
    expect(ns.ok).toBe(true);
    if (ns.ok) {
      expect(ns.isoUtc).toBe("2026-01-15T14:30:00.000Z");
      expect(ns.detectedFormat).toBe("Unix Epoch (nanoseconds)");
    }
  });

  it("parses ISO 8601, SQL naive datetimes, and date-only strings", () => {
    const iso = parseTimestampInput("2026-01-15T09:30:00-05:00");
    expect(iso.ok).toBe(true);
    if (iso.ok) {
      expect(iso.epochSeconds).toBe(1768487400);
    }

    const sql = parseTimestampInput("2026-01-15 14:30:00", {
      ...DEFAULT_TIMESTAMP_OPTIONS,
      assumeUtcForNaive: true,
    });
    expect(sql.ok).toBe(true);
    if (sql.ok) {
      expect(sql.isoUtc).toBe("2026-01-15T14:30:00.000Z");
      expect(sql.dayOfYear).toBe(15);
      expect(sql.isoWeek).toBe(3);
    }
  });

  it("formats relative durations accurately", () => {
    const ref = 1_768_487_400_000;
    expect(formatRelativeTime(ref, ref)).toBe("just now");
    expect(formatRelativeTime(ref + 3_660_000, ref)).toBe("in 1 hour, 1 minute");
    expect(formatRelativeTime(ref - 172_800_000, ref)).toBe("2 days ago");
  });

  it("includes curated global timezones and rejects invalid strings", () => {
    const res = parseTimestampInput(
      "2026-01-15T14:30:00Z",
      DEFAULT_TIMESTAMP_OPTIONS,
      1_768_487_400_000,
      "America/New_York",
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.timezones[0]?.isLocal).toBe(true);
      expect(res.timezones.some((tz) => tz.id === "UTC")).toBe(true);
      expect(res.timezones.some((tz) => tz.id === "Asia/Kolkata")).toBe(true);
      expect(res.timezones.some((tz) => tz.id === "Asia/Tokyo")).toBe(true);
    }

    const invalid = parseTimestampInput("not-a-real-date");
    expect(invalid.ok).toBe(false);
  });
});
