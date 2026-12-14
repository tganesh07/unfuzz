import type {
  FormatResult,
  TimestampOptions,
  TimestampUnitMode,
} from "./types";

export const TIMESTAMP_SAMPLE_INPUT = "1768487400";

export const DEFAULT_TIMESTAMP_OPTIONS: TimestampOptions = {
  unitMode: "auto",
  assumeUtcForNaive: true,
};

export interface TimezoneZoneSpec {
  id: string;
  label: string;
  region: string;
}

export const CURATED_TIMEZONES: ReadonlyArray<TimezoneZoneSpec> = [
  { id: "UTC", label: "UTC", region: "Coordinated Universal Time" },
  { id: "America/New_York", label: "New York", region: "US Eastern" },
  { id: "America/Chicago", label: "Chicago", region: "US Central" },
  { id: "America/Los_Angeles", label: "Los Angeles", region: "US Pacific" },
  { id: "Europe/London", label: "London", region: "United Kingdom" },
  { id: "Europe/Berlin", label: "Berlin", region: "Central Europe" },
  { id: "Asia/Kolkata", label: "Kolkata", region: "India (IST)" },
  { id: "Asia/Singapore", label: "Singapore", region: "Southeast Asia" },
  { id: "Asia/Tokyo", label: "Tokyo", region: "Japan (JST)" },
  { id: "Australia/Sydney", label: "Sydney", region: "Australia Eastern" },
];

export interface FormattedTimezoneRow {
  id: string;
  label: string;
  region: string;
  formatted: string;
  offsetLabel: string;
  isLocal?: boolean;
}

export interface ParsedTimestamp {
  ok: true;
  date: Date;
  epochMs: number;
  epochSeconds: number;
  epochMicroseconds: string;
  epochNanoseconds: string;
  detectedFormat: string;
  isoUtc: string;
  rfc2822Utc: string;
  sqlUtc: string;
  dateOnlyUtc: string;
  relative: string;
  dayOfYear: number;
  isoWeek: number;
  timezones: FormattedTimezoneRow[];
}

export interface TimestampParseError {
  ok: false;
  error: string;
}

export type TimestampParseResult = ParsedTimestamp | TimestampParseError;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function pad3(n: number): string {
  return String(n).padStart(3, "0");
}

function formatSqlUtc(date: Date): string {
  const ms = date.getUTCMilliseconds();
  const base =
    `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())} ` +
    `${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())}:${pad2(date.getUTCSeconds())}`;
  return ms === 0 ? base : `${base}.${pad3(ms)}`;
}

function getDayOfYearUtc(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const current = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  return Math.floor((current - start) / 86_400_000) + 1;
}

function getIsoWeekUtc(date: Date): number {
  const target = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  return Math.ceil(((target.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

export function formatRelativeTime(targetMs: number, referenceMs: number): string {
  const diffMs = targetMs - referenceMs;
  const absSec = Math.round(Math.abs(diffMs) / 1000);

  if (absSec < 2) {
    return "just now";
  }

  const units: Array<{ label: string; seconds: number }> = [
    { label: "year", seconds: 31_536_000 },
    { label: "month", seconds: 2_592_000 },
    { label: "day", seconds: 86_400 },
    { label: "hour", seconds: 3_600 },
    { label: "minute", seconds: 60 },
    { label: "second", seconds: 1 },
  ];

  let remaining = absSec;
  const parts: string[] = [];

  for (const unit of units) {
    if (remaining >= unit.seconds) {
      const count = Math.floor(remaining / unit.seconds);
      remaining %= unit.seconds;
      parts.push(`${count} ${unit.label}${count === 1 ? "" : "s"}`);
      if (parts.length === 2) {
        break;
      }
    }
  }

  const phrase = parts.join(", ");
  return diffMs >= 0 ? `in ${phrase}` : `${phrase} ago`;
}

function formatInTimezone(date: Date, timeZone: string): {
  formatted: string;
  offsetLabel: string;
} {
  try {
    const dtf = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "short",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const offsetDtf = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortOffset",
      hour: "2-digit",
    });
    const offsetPart =
      offsetDtf.formatToParts(date).find((p) => p.type === "timeZoneName")
        ?.value ?? timeZone;
    return {
      formatted: dtf.format(date),
      offsetLabel: offsetPart,
    };
  } catch {
    return {
      formatted: date.toISOString(),
      offsetLabel: timeZone,
    };
  }
}

function resolveNumericEpoch(
  raw: string,
  unitMode: TimestampUnitMode,
): { epochMs: number; detectedFormat: string } | null {
  if (!/^[+-]?\d+(\.\d+)?$/.test(raw)) {
    return null;
  }

  const numeric = Number(raw);
  if (!Number.isFinite(numeric)) {
    return null;
  }

  const abs = Math.abs(numeric);
  let resolvedUnit: Exclude<TimestampUnitMode, "auto">;
  if (unitMode !== "auto") {
    resolvedUnit = unitMode;
  } else if (abs >= 1e17) {
    resolvedUnit = "ns";
  } else if (abs >= 1e14) {
    resolvedUnit = "us";
  } else if (abs >= 1e11) {
    resolvedUnit = "ms";
  } else {
    resolvedUnit = "s";
  }

  switch (resolvedUnit) {
    case "s":
      return {
        epochMs: Math.round(numeric * 1000),
        detectedFormat: "Unix Epoch (seconds)",
      };
    case "ms":
      return {
        epochMs: Math.round(numeric),
        detectedFormat: "Unix Epoch (milliseconds)",
      };
    case "us":
      return {
        epochMs: Math.round(numeric / 1000),
        detectedFormat: "Unix Epoch (microseconds)",
      };
    case "ns":
      return {
        epochMs: Math.round(numeric / 1_000_000),
        detectedFormat: "Unix Epoch (nanoseconds)",
      };
  }
}

function parseDateString(
  raw: string,
  assumeUtcForNaive: boolean,
): { epochMs: number; detectedFormat: string } | null {
  // SQL / Naive ISO datetime without timezone: YYYY-MM-DD[ T]HH:mm(:ss(.sss)?)?
  const naiveDateTimeMatch = raw.match(
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?$/,
  );
  if (naiveDateTimeMatch) {
    const [, y, mo, d, h, mi, s = "00", frac = ""] = naiveDateTimeMatch;
    const msStr = frac.slice(0, 3).padEnd(3, "0");
    if (assumeUtcForNaive) {
      const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}.${msStr}Z`;
      const parsed = Date.parse(iso);
      if (!Number.isNaN(parsed)) {
        return { epochMs: parsed, detectedFormat: "Date/Time (assumed UTC)" };
      }
    } else {
      const localDate = new Date(
        Number(y),
        Number(mo) - 1,
        Number(d),
        Number(h),
        Number(mi),
        Number(s),
        Number(msStr),
      );
      if (!Number.isNaN(localDate.getTime())) {
        return {
          epochMs: localDate.getTime(),
          detectedFormat: "Date/Time (assumed Local)",
        };
      }
    }
  }

  // Date-only YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const parsed = assumeUtcForNaive
      ? Date.parse(`${raw}T00:00:00.000Z`)
      : new Date(
          Number(raw.slice(0, 4)),
          Number(raw.slice(5, 7)) - 1,
          Number(raw.slice(8, 10)),
        ).getTime();
    if (!Number.isNaN(parsed)) {
      return {
        epochMs: parsed,
        detectedFormat: assumeUtcForNaive
          ? "ISO Date (UTC midnight)"
          : "ISO Date (Local midnight)",
      };
    }
  }

  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) {
    const isIso = /^\d{4}-\d{2}-\d{2}T/.test(raw);
    return {
      epochMs: parsed,
      detectedFormat: isIso ? "ISO 8601" : "Date String (RFC 2822 / JS)",
    };
  }

  return null;
}

export function parseTimestampInput(
  input: string,
  options: TimestampOptions = DEFAULT_TIMESTAMP_OPTIONS,
  referenceMs: number = 1_767_225_600_000,
  localTimeZone?: string,
): TimestampParseResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "Enter a Unix timestamp (seconds/ms/µs/ns) or date string to convert.",
    };
  }

  const numericResolved = resolveNumericEpoch(trimmed, options.unitMode);
  const resolved =
    numericResolved ?? parseDateString(trimmed, options.assumeUtcForNaive);

  if (!resolved) {
    return {
      ok: false,
      error: `Could not parse "${trimmed}" as a Unix epoch or valid date string.`,
    };
  }

  const date = new Date(resolved.epochMs);
  if (Number.isNaN(date.getTime())) {
    return {
      ok: false,
      error: "Timestamp is out of JavaScript Date range (±8.64e15 ms).",
    };
  }

  const epochMs = date.getTime();
  const epochSeconds = Math.floor(epochMs / 1000);
  const bigMs = BigInt(epochMs);

  const detectedLocalTz =
    localTimeZone ??
    Intl.DateTimeFormat().resolvedOptions().timeZone ??
    "UTC";

  const timezones: FormattedTimezoneRow[] = [];

  // Always show Local first if distinct from UTC (or mark Local)
  const localFmt = formatInTimezone(date, detectedLocalTz);
  timezones.push({
    id: detectedLocalTz,
    label: `Local (${detectedLocalTz})`,
    region: "Browser Timezone",
    formatted: localFmt.formatted,
    offsetLabel: localFmt.offsetLabel,
    isLocal: true,
  });

  for (const spec of CURATED_TIMEZONES) {
    if (spec.id === detectedLocalTz) {
      continue;
    }
    const fmt = formatInTimezone(date, spec.id);
    timezones.push({
      id: spec.id,
      label: spec.label,
      region: spec.region,
      formatted: fmt.formatted,
      offsetLabel: fmt.offsetLabel,
    });
  }

  return {
    ok: true,
    date,
    epochMs,
    epochSeconds,
    epochMicroseconds: (bigMs * BigInt(1000)).toString(),
    epochNanoseconds: (bigMs * BigInt(1_000_000)).toString(),
    detectedFormat: resolved.detectedFormat,
    isoUtc: date.toISOString(),
    rfc2822Utc: date.toUTCString(),
    sqlUtc: formatSqlUtc(date),
    dateOnlyUtc: date.toISOString().slice(0, 10),
    relative: formatRelativeTime(epochMs, referenceMs),
    dayOfYear: getDayOfYearUtc(date),
    isoWeek: getIsoWeekUtc(date),
    timezones,
  };
}

export function runTimestampPreview(
  input: string,
  options: TimestampOptions = DEFAULT_TIMESTAMP_OPTIONS,
): FormatResult {
  const parsed = parseTimestampInput(input, options);
  if (!parsed.ok) {
    return {
      ok: false,
      output: "",
      error: { message: parsed.error },
    };
  }
  return {
    ok: true,
    output: parsed.isoUtc,
    statusLabel: parsed.detectedFormat,
  };
}
