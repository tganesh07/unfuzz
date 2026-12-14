import { describe, expect, it } from "vitest";
import {
  CRON_SAMPLE_INPUT,
  DEFAULT_CRON_OPTIONS,
  parseCronExpression,
} from "../cron";

describe("cron expression parser", () => {
  // Fixed anchor: Thu, 2026-01-01 00:00:00 UTC
  const anchorMs = Date.UTC(2026, 0, 1, 0, 0, 0);

  it("explains weekday schedules and computes accurate next UTC runs", () => {
    const res = parseCronExpression(
      CRON_SAMPLE_INPUT, // "30 9 * * 1-5"
      { ...DEFAULT_CRON_OPTIONS, runCount: 5, timezone: "utc" },
      anchorMs,
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.summary).toBe("At 09:30, Monday through Friday");
      expect(res.fields).toHaveLength(5);
      expect(res.nextRuns).toHaveLength(5);
      // 2026-01-01 is Thursday, 2026-01-02 is Friday, 2026-01-03/04 skipped (weekend), 2026-01-05 is Monday
      expect(res.nextRuns[0].isoUtc).toBe("2026-01-01T09:30:00.000Z");
      expect(res.nextRuns[1].isoUtc).toBe("2026-01-02T09:30:00.000Z");
      expect(res.nextRuns[2].isoUtc).toBe("2026-01-05T09:30:00.000Z");
    }
  });

  it("supports step syntax, named months/weekdays, and macros", () => {
    const step = parseCronExpression(
      "*/15 * * * *",
      { timezone: "utc", runCount: 4 },
      anchorMs,
    );
    expect(step.ok).toBe(true);
    if (step.ok) {
      expect(step.summary).toBe("Every 15 minutes");
      expect(step.nextRuns[0].isoUtc).toBe("2026-01-01T00:15:00.000Z");
      expect(step.nextRuns[1].isoUtc).toBe("2026-01-01T00:30:00.000Z");
    }

    const macro = parseCronExpression(
      "@daily",
      { timezone: "utc", runCount: 2 },
      anchorMs,
    );
    expect(macro.ok).toBe(true);
    if (macro.ok) {
      expect(macro.normalized).toBe("0 0 * * *");
      expect(macro.macroExpandedFrom).toBe("@daily");
      expect(macro.nextRuns[0].isoUtc).toBe("2026-01-02T00:00:00.000Z");
    }

    const named = parseCronExpression(
      "0 8 15 JAN,JUL MON",
      { timezone: "utc", runCount: 3 },
      anchorMs,
    );
    expect(named.ok).toBe(true);
    if (named.ok) {
      expect(named.fields[3].values).toEqual([1, 7]);
      expect(named.fields[4].values).toEqual([1]);
    }
  });

  it("handles Sunday as 7 and rejects malformed expressions", () => {
    const sun7 = parseCronExpression("0 12 * * 7", DEFAULT_CRON_OPTIONS, anchorMs);
    expect(sun7.ok).toBe(true);
    if (sun7.ok) {
      expect(sun7.fields[4].values).toEqual([0]);
      expect(sun7.summary).toBe("At 12:00, only on Sunday");
    }

    expect(parseCronExpression("* * *").ok).toBe(false);
    expect(parseCronExpression("60 * * * *").ok).toBe(false);
    expect(parseCronExpression("0 25 * * *").ok).toBe(false);
    expect(parseCronExpression("*/0 * * * *").ok).toBe(false);
  });
});
