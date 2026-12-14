import type { FormatResult, RegexTesterOptions } from "./types";

export const REGEX_FLAGS: ReadonlyArray<{
  flag: string;
  label: string;
  title: string;
}> = [
  { flag: "g", label: "g", title: "Global — find all matches" },
  { flag: "i", label: "i", title: "Ignore case" },
  { flag: "m", label: "m", title: "Multiline — ^ and $ match line boundaries" },
  { flag: "s", label: "s", title: "DotAll — . matches newlines" },
  { flag: "u", label: "u", title: "Unicode mode" },
];

export interface RegexPreset {
  id: string;
  label: string;
  pattern: string;
  flags: string;
  replacement: string;
  sampleText: string;
}

export const REGEX_PRESETS: ReadonlyArray<RegexPreset> = [
  {
    id: "logs",
    label: "Log Lines",
    pattern:
      "^(?<ts>\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z)\\s+\\[(?<level>INFO|WARN|ERROR)\\]\\s+(?<service>[a-z-]+):\\s+(?<msg>.+)$",
    flags: "gm",
    replacement: "[$<level>] $<service> -> $<msg>",
    sampleText: `2026-12-14T15:01:12Z [INFO] sql-engine: Formatted 420-line T-SQL query in 4ms
2026-12-14T15:02:05Z [WARN] json-parser: Large payload (640 KB) switched to manual mode
2026-12-14T15:03:49Z [ERROR] xml-validator: Unclosed <service> tag at line 18`,
  },
  {
    id: "email",
    label: "Emails",
    pattern: "([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})",
    flags: "g",
    replacement: "$1 [at] $2",
    sampleText:
      "Contact engineering@unfuzz.app or security.team+alerts@corp.example.co.uk (skip invalid@localhost).",
  },
  {
    id: "ipv4",
    label: "IPv4",
    pattern:
      "\\b(?:(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\b",
    flags: "g",
    replacement: "[REDACTED_IP]",
    sampleText:
      "Allowed gateways: 10.0.14.25 and 192.168.1.1; invalid octet 999.10.0.1 should not match.",
  },
  {
    id: "uuid",
    label: "UUID",
    pattern:
      "\\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\b",
    flags: "gi",
    replacement: "<UUID>",
    sampleText:
      "request_id=550e8400-e29b-41d4-a716-446655440000 parent=01945f2c-8a1b-7c3d-9e2f-123456789abc",
  },
  {
    id: "sql-brackets",
    label: "SQL [Table]",
    pattern: "\\[([^\\]]+)\\]",
    flags: "g",
    replacement: "$1",
    sampleText:
      "SELECT [o].[Id], [o].[Total] FROM [SalesDB].[dbo].[Orders] [o] WHERE [o].[Status] = 'paid';",
  },
];

export const DEFAULT_REGEX_PRESET = REGEX_PRESETS[0];

export const DEFAULT_REGEX_OPTIONS: RegexTesterOptions = {
  pattern: DEFAULT_REGEX_PRESET.pattern,
  flags: DEFAULT_REGEX_PRESET.flags,
  replacement: DEFAULT_REGEX_PRESET.replacement,
};

export const REGEX_SAMPLE_INPUT = DEFAULT_REGEX_PRESET.sampleText;

export interface RegexMatchEntry {
  matchIndex: number;
  index: number;
  end: number;
  text: string;
  groups: Array<string | undefined>;
  namedGroups: Record<string, string | undefined>;
}

export interface RegexTextSegment {
  text: string;
  isMatch: boolean;
  matchIndex: number | null;
}

export type RegexTestResult =
  | {
      ok: true;
      matches: RegexMatchEntry[];
      segments: RegexTextSegment[];
      replaced: string;
      truncated: boolean;
    }
  | {
      ok: false;
      error: {
        message: string;
      };
    };

const MAX_MATCHES = 1000;

export function normalizeRegexFlags(rawFlags: string): string {
  const validOrder = ["g", "i", "m", "s", "u"];
  const set = new Set(rawFlags.split(""));
  return validOrder.filter((f) => set.has(f)).join("");
}

export function runRegexTest(
  text: string,
  options: RegexTesterOptions = DEFAULT_REGEX_OPTIONS,
): RegexTestResult {
  if (options.pattern.length === 0) {
    return {
      ok: true,
      matches: [],
      segments: text.length > 0 ? [{ text, isMatch: false, matchIndex: null }] : [],
      replaced: text,
      truncated: false,
    };
  }

  const flags = normalizeRegexFlags(options.flags);

  let regex: RegExp;
  try {
    regex = new RegExp(options.pattern, flags);
  } catch (err) {
    return {
      ok: false,
      error: {
        message:
          err instanceof Error ? err.message : "Invalid regular expression.",
      },
    };
  }

  const matches: RegexMatchEntry[] = [];
  let truncated = false;

  if (flags.includes("g")) {
    regex.lastIndex = 0;
    let execRes = regex.exec(text);
    while (execRes !== null) {
      if (matches.length >= MAX_MATCHES) {
        truncated = true;
        break;
      }

      const matchText = execRes[0];
      const start = execRes.index;
      const end = start + matchText.length;

      matches.push({
        matchIndex: matches.length,
        index: start,
        end,
        text: matchText,
        groups: execRes.slice(1),
        namedGroups: execRes.groups ? { ...execRes.groups } : {},
      });

      // Prevent infinite loops on zero-length matches (e.g., ^, $, a*)
      if (matchText.length === 0) {
        if (regex.lastIndex >= text.length) {
          break;
        }
        regex.lastIndex += 1;
      }

      execRes = regex.exec(text);
    }
  } else {
    const execRes = regex.exec(text);
    if (execRes !== null) {
      const matchText = execRes[0];
      matches.push({
        matchIndex: 0,
        index: execRes.index,
        end: execRes.index + matchText.length,
        text: matchText,
        groups: execRes.slice(1),
        namedGroups: execRes.groups ? { ...execRes.groups } : {},
      });
    }
  }

  const segments: RegexTextSegment[] = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.index > cursor) {
      segments.push({
        text: text.slice(cursor, m.index),
        isMatch: false,
        matchIndex: null,
      });
    }
    if (m.end > m.index) {
      segments.push({
        text: text.slice(m.index, m.end),
        isMatch: true,
        matchIndex: m.matchIndex,
      });
      cursor = m.end;
    }
  }
  if (cursor < text.length) {
    segments.push({
      text: text.slice(cursor),
      isMatch: false,
      matchIndex: null,
    });
  }

  let replaced = text;
  if (options.replacement.length > 0 || matches.length > 0) {
    try {
      const replaceRegex = new RegExp(options.pattern, flags);
      replaced = text.replace(replaceRegex, options.replacement);
    } catch {
      replaced = text;
    }
  }

  return {
    ok: true,
    matches,
    segments,
    replaced,
    truncated,
  };
}

export function runRegexPreview(
  input: string,
  options: RegexTesterOptions = DEFAULT_REGEX_OPTIONS,
): FormatResult {
  const res = runRegexTest(input, options);
  if (!res.ok) {
    return { ok: false, output: "", error: res.error };
  }
  return {
    ok: true,
    output: res.matches.map((m) => m.text).join("\n"),
    statusLabel: `${res.matches.length} ${res.matches.length === 1 ? "match" : "matches"}`,
  };
}
