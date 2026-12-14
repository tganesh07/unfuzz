import type { CronParserOptions, CronTimezoneMode, FormatResult } from "./types";

export const CRON_SAMPLE_INPUT = "30 9 * * 1-5";

export const DEFAULT_CRON_OPTIONS: CronParserOptions = {
  timezone: "utc",
  runCount: 10,
};

export interface CronPreset {
  label: string;
  expression: string;
}

export const CRON_PRESETS: ReadonlyArray<CronPreset> = [
  { label: "Every 5 min", expression: "*/5 * * * *" },
  { label: "Hourly", expression: "0 * * * *" },
  { label: "Weekdays 09:30", expression: "30 9 * * 1-5" },
  { label: "Daily 02:00", expression: "0 2 * * *" },
  { label: "Mon/Wed/Fri 08:00", expression: "0 8 * * MON,WED,FRI" },
  { label: "Monthly (1st)", expression: "0 0 1 * *" },
  { label: "Weekly (Sun)", expression: "0 0 * * 0" },
  { label: "Every 15m (Work)", expression: "*/15 9-17 * * 1-5" },
];

const CRON_MACROS: Record<string, string> = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_MAP: Record<string, number> = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
};

const DOW_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const DOW_MAP: Record<string, number> = {
  SUN: 0,
  MON: 1,
  TUE: 2,
  WED: 3,
  THU: 4,
  FRI: 5,
  SAT: 6,
};

export interface CronFieldBreakdown {
  key: "minute" | "hour" | "dom" | "month" | "dow";
  label: string;
  token: string;
  range: string;
  meaning: string;
  values: number[];
  isWildcard: boolean;
}

export interface CronNextRun {
  index: number;
  isoUtc: string;
  formatted: string;
  epochSeconds: number;
}

export type CronParseResult =
  | {
      ok: true;
      normalized: string;
      macroExpandedFrom?: string;
      summary: string;
      fields: CronFieldBreakdown[];
      nextRuns: CronNextRun[];
    }
  | {
      ok: false;
      error: string;
    };

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseValueToken(
  token: string,
  min: number,
  max: number,
  nameMap?: Record<string, number>,
  allowSevenAsZero?: boolean,
): number | null {
  const upper = token.toUpperCase();
  if (nameMap && Object.prototype.hasOwnProperty.call(nameMap, upper)) {
    return nameMap[upper];
  }
  if (!/^\d+$/.test(token)) {
    return null;
  }
  const num = Number(token);
  if (allowSevenAsZero && num === 7) {
    return 0;
  }
  if (num < min || num > max) {
    return null;
  }
  return num;
}

function parseCronField(
  raw: string,
  min: number,
  max: number,
  label: string,
  nameMap?: Record<string, number>,
  allowSevenAsZero?: boolean,
): { ok: true; values: number[]; isWildcard: boolean } | { ok: false; error: string } {
  const values = new Set<number>();
  const isWildcard = raw === "*";
  const parts = raw.split(",");

  for (const part of parts) {
    if (!part) {
      return { ok: false, error: `${label}: empty list item in "${raw}".` };
    }

    const slashSegments = part.split("/");
    if (slashSegments.length > 2) {
      return { ok: false, error: `${label}: invalid step syntax "${part}".` };
    }

    const [rangePart, stepPart] = slashSegments;
    let step = 1;
    if (stepPart !== undefined) {
      if (!/^\d+$/.test(stepPart)) {
        return { ok: false, error: `${label}: step "${stepPart}" must be a positive integer.` };
      }
      step = Number(stepPart);
      if (step <= 0) {
        return { ok: false, error: `${label}: step must be greater than 0.` };
      }
    }

    if (rangePart === "*") {
      for (let v = min; v <= max; v += step) {
        values.add(v);
      }
      continue;
    }

    if (rangePart.includes("-")) {
      const bounds = rangePart.split("-");
      if (bounds.length !== 2 || !bounds[0] || !bounds[1]) {
        return { ok: false, error: `${label}: invalid range "${rangePart}".` };
      }
      const start = parseValueToken(
        bounds[0],
        min,
        max,
        nameMap,
        allowSevenAsZero,
      );
      const rawEndUpper = bounds[1].toUpperCase();
      // Special case: 5-7 for day-of-week means Fri(5), Sat(6), Sun(0)
      const isDowWrapToSeven = allowSevenAsZero && bounds[1] === "7";
      const end = isDowWrapToSeven
        ? 7
        : parseValueToken(rawEndUpper, min, max, nameMap, false);

      if (start === null || end === null) {
        return {
          ok: false,
          error: `${label}: value out of range (${min}–${max}) in "${rangePart}".`,
        };
      }
      if (start > end) {
        return {
          ok: false,
          error: `${label}: range start (${bounds[0]}) cannot exceed end (${bounds[1]}).`,
        };
      }
      for (let v = start; v <= end; v += step) {
        values.add(allowSevenAsZero && v === 7 ? 0 : v);
      }
      continue;
    }

    const single = parseValueToken(
      rangePart,
      min,
      max,
      nameMap,
      allowSevenAsZero,
    );
    if (single === null) {
      return {
        ok: false,
        error: `${label}: invalid value "${rangePart}" (allowed ${min}–${max}).`,
      };
    }

    if (stepPart !== undefined) {
      for (let v = single; v <= max; v += step) {
        values.add(v);
      }
    } else {
      values.add(single);
    }
  }

  return {
    ok: true,
    values: Array.from(values).sort((a, b) => a - b),
    isWildcard,
  };
}

function formatNameList(values: number[], names: string[], offset = 0): string {
  const labels = values.map((v) => names[v - offset] ?? String(v));
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")}, and ${labels[labels.length - 1]}`;
}

function describeField(
  key: CronFieldBreakdown["key"],
  token: string,
  values: number[],
): string {
  if (token === "*") {
    switch (key) {
      case "minute":
        return "Every minute (0–59)";
      case "hour":
        return "Every hour (0–23)";
      case "dom":
        return "Every day of the month";
      case "month":
        return "Every month";
      case "dow":
        return "Every day of the week";
    }
  }

  const stepMatch = token.match(/^\*\/(\d+)$/);
  if (stepMatch) {
    const n = Number(stepMatch[1]);
    switch (key) {
      case "minute":
        return `Every ${n} minutes`;
      case "hour":
        return `Every ${n} hours`;
      case "dom":
        return `Every ${n} days`;
      case "month":
        return `Every ${n} months`;
      case "dow":
        return `Every ${n} days of the week`;
    }
  }

  if (key === "month") {
    return formatNameList(values, MONTH_NAMES, 1);
  }
  if (key === "dow") {
    if (
      values.length === 5 &&
      values[0] === 1 &&
      values[4] === 5
    ) {
      return "Monday through Friday";
    }
    if (values.length === 2 && values[0] === 0 && values[1] === 6) {
      return "Saturday and Sunday";
    }
    return formatNameList(values, DOW_NAMES, 0);
  }
  if (key === "minute") {
    return values.length === 1
      ? `At minute :${pad2(values[0])}`
      : `At minutes ${values.map(pad2).join(", ")}`;
  }
  if (key === "hour") {
    return values.length === 1
      ? `At hour ${pad2(values[0])}:00`
      : `At hours ${values.map((h) => `${pad2(h)}:00`).join(", ")}`;
  }
  return values.length === 1
    ? `On day ${values[0]} of the month`
    : `On days ${values.join(", ")} of the month`;
}

function buildHumanSummary(fields: CronFieldBreakdown[]): string {
  const [minF, hourF, domF, monthF, dowF] = fields;
  const parts: string[] = [];

  // Time portion
  if (minF.isWildcard && hourF.isWildcard) {
    parts.push("Every minute");
  } else if (/^\*\/(\d+)$/.test(minF.token) && hourF.isWildcard) {
    parts.push(`Every ${minF.token.slice(2)} minutes`);
  } else if (minF.values.length === 1 && hourF.isWildcard) {
    parts.push(`Every hour at minute :${pad2(minF.values[0])}`);
  } else if (minF.values.length === 1 && /^\*\/(\d+)$/.test(hourF.token)) {
    parts.push(
      `Every ${hourF.token.slice(2)} hours at minute :${pad2(minF.values[0])}`,
    );
  } else if (minF.values.length === 1 && hourF.values.length === 1) {
    parts.push(`At ${pad2(hourF.values[0])}:${pad2(minF.values[0])}`);
  } else {
    parts.push(
      `${describeField("minute", minF.token, minF.values)}, ${describeField("hour", hourF.token, hourF.values).toLowerCase()}`,
    );
  }

  // Day of month / Day of week
  if (!domF.isWildcard && !dowF.isWildcard) {
    parts.push(
      `${describeField("dom", domF.token, domF.values).toLowerCase()}, or on ${describeField("dow", dowF.token, dowF.values)}`,
    );
  } else if (!domF.isWildcard) {
    parts.push(describeField("dom", domF.token, domF.values).toLowerCase());
  } else if (!dowF.isWildcard) {
    const dowDesc = describeField("dow", dowF.token, dowF.values);
    parts.push(
      dowDesc.includes("through") ? dowDesc : `only on ${dowDesc}`,
    );
  }

  // Month
  if (!monthF.isWildcard) {
    parts.push(`in ${describeField("month", monthF.token, monthF.values)}`);
  }

  return parts.join(", ");
}

function formatRunDate(date: Date, timezone: CronTimezoneMode): string {
  const tzOption = timezone === "utc" ? "UTC" : undefined;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: tzOption,
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).format(date);
}

function computeNextRuns(
  fields: CronFieldBreakdown[],
  fromMs: number,
  count: number,
  timezone: CronTimezoneMode,
): CronNextRun[] {
  const minSet = new Set(fields[0].values);
  const hourSet = new Set(fields[1].values);
  const domSet = new Set(fields[2].values);
  const monthSet = new Set(fields[3].values);
  const dowSet = new Set(fields[4].values);
  const domWild = fields[2].isWildcard;
  const dowWild = fields[4].isWildcard;

  const isUtc = timezone === "utc";
  // Start from the next whole minute strictly after fromMs
  const cursor = new Date(fromMs);
  cursor.setSeconds(0, 0);
  cursor.setTime(cursor.getTime() + 60_000);

  const maxMs = fromMs + 4 * 366 * 86_400_000;
  const runs: CronNextRun[] = [];
  let iterations = 0;

  while (runs.length < count && cursor.getTime() <= maxMs && iterations < 50_000) {
    iterations += 1;

    const month = (isUtc ? cursor.getUTCMonth() : cursor.getMonth()) + 1;
    if (!monthSet.has(month)) {
      if (isUtc) {
        cursor.setUTCMonth(cursor.getUTCMonth() + 1, 1);
        cursor.setUTCHours(0, 0, 0, 0);
      } else {
        cursor.setMonth(cursor.getMonth() + 1, 1);
        cursor.setHours(0, 0, 0, 0);
      }
      continue;
    }

    const dom = isUtc ? cursor.getUTCDate() : cursor.getDate();
    const dow = isUtc ? cursor.getUTCDay() : cursor.getDay();
    const dayMatches =
      domWild && dowWild
        ? true
        : domWild
          ? dowSet.has(dow)
          : dowWild
            ? domSet.has(dom)
            : domSet.has(dom) || dowSet.has(dow);

    if (!dayMatches) {
      if (isUtc) {
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        cursor.setUTCHours(0, 0, 0, 0);
      } else {
        cursor.setDate(cursor.getDate() + 1);
        cursor.setHours(0, 0, 0, 0);
      }
      continue;
    }

    const hour = isUtc ? cursor.getUTCHours() : cursor.getHours();
    if (!hourSet.has(hour)) {
      if (isUtc) {
        cursor.setUTCHours(cursor.getUTCHours() + 1, 0, 0, 0);
      } else {
        cursor.setHours(cursor.getHours() + 1, 0, 0, 0);
      }
      continue;
    }

    const minute = isUtc ? cursor.getUTCMinutes() : cursor.getMinutes();
    if (!minSet.has(minute)) {
      cursor.setTime(cursor.getTime() + 60_000);
      continue;
    }

    runs.push({
      index: runs.length + 1,
      isoUtc: cursor.toISOString(),
      formatted: formatRunDate(cursor, timezone),
      epochSeconds: Math.floor(cursor.getTime() / 1000),
    });
    cursor.setTime(cursor.getTime() + 60_000);
  }

  return runs;
}

export function parseCronExpression(
  input: string,
  options: CronParserOptions = DEFAULT_CRON_OPTIONS,
  referenceMs: number = 1_767_225_600_000,
): CronParseResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "Enter a 5-field cron expression (e.g. '30 9 * * 1-5') or macro (e.g. '@daily').",
    };
  }

  let macroExpandedFrom: string | undefined;
  let normalized = trimmed;
  const lower = trimmed.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(CRON_MACROS, lower)) {
    macroExpandedFrom = trimmed;
    normalized = CRON_MACROS[lower];
  }

  const tokens = normalized.split(/\s+/);
  if (tokens.length !== 5) {
    return {
      ok: false,
      error: `Expected 5 space-separated fields (minute hour day-of-month month day-of-week), found ${tokens.length}.`,
    };
  }

  const specs: Array<{
    key: CronFieldBreakdown["key"];
    label: string;
    min: number;
    max: number;
    range: string;
    nameMap?: Record<string, number>;
    allowSevenAsZero?: boolean;
  }> = [
    { key: "minute", label: "Minute", min: 0, max: 59, range: "0–59" },
    { key: "hour", label: "Hour", min: 0, max: 23, range: "0–23" },
    { key: "dom", label: "Day of Month", min: 1, max: 31, range: "1–31" },
    {
      key: "month",
      label: "Month",
      min: 1,
      max: 12,
      range: "1–12 / JAN–DEC",
      nameMap: MONTH_MAP,
    },
    {
      key: "dow",
      label: "Day of Week",
      min: 0,
      max: 6,
      range: "0–6 / SUN–SAT",
      nameMap: DOW_MAP,
      allowSevenAsZero: true,
    },
  ];

  const fields: CronFieldBreakdown[] = [];
  for (let i = 0; i < specs.length; i += 1) {
    const spec = specs[i];
    const token = tokens[i];
    const parsed = parseCronField(
      token,
      spec.min,
      spec.max,
      spec.label,
      spec.nameMap,
      spec.allowSevenAsZero,
    );
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }
    fields.push({
      key: spec.key,
      label: spec.label,
      token,
      range: spec.range,
      meaning: describeField(spec.key, token, parsed.values),
      values: parsed.values,
      isWildcard: parsed.isWildcard,
    });
  }

  const summary = buildHumanSummary(fields);
  const nextRuns = computeNextRuns(
    fields,
    referenceMs,
    Math.min(Math.max(options.runCount, 1), 25),
    options.timezone,
  );

  return {
    ok: true,
    normalized: tokens.join(" "),
    macroExpandedFrom,
    summary,
    fields,
    nextRuns,
  };
}

export function runCronPreview(
  input: string,
  options: CronParserOptions = DEFAULT_CRON_OPTIONS,
): FormatResult {
  const parsed = parseCronExpression(input, options);
  if (!parsed.ok) {
    return {
      ok: false,
      output: "",
      error: { message: parsed.error },
    };
  }
  return {
    ok: true,
    output: parsed.summary,
    statusLabel: `${parsed.nextRuns.length} upcoming runs`,
  };
}
