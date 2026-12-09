import type {
  FormatResult,
  IndentOption,
  JsonFormatterOptions,
} from "./types";

export const DEFAULT_JSON_OPTIONS: JsonFormatterOptions = {
  mode: "prettify",
  indent: "2",
  sortKeys: false,
};

export const JSON_SAMPLE_INPUT = `{"service":"byte-beauty","version":"1.0.0","privacy":{"clientSideOnly":true,"telemetry":false,"storage":"none"},"tools":[{"slug":"sql-formatter","dialects":["postgresql","mysql","bigquery"]},{"slug":"json-formatter","features":["prettify","minify","sort-keys"]}],"meta":{"updated":"2026-12-08T00:00:00Z","region":"edge"}}`;

function resolveIndent(indent: IndentOption): string {
  if (indent === "tab") {
    return "\t";
  }
  return indent === "4" ? "    " : "  ";
}

export function sortJsonKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeysDeep);
  }

  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const sortedEntries = Object.keys(record)
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
      .map((key) => [key, sortJsonKeysDeep(record[key])] as const);
    return Object.fromEntries(sortedEntries);
  }

  return value;
}

function offsetToLineColumn(
  text: string,
  offset: number,
): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(offset, text.length));
  let line = 1;
  let lastNewlineIndex = -1;

  for (let i = 0; i < clamped; i += 1) {
    if (text.charCodeAt(i) === 10) {
      line += 1;
      lastNewlineIndex = i;
    }
  }

  return {
    line,
    column: clamped - lastNewlineIndex,
  };
}

function parseJsonErrorLocation(
  input: string,
  message: string,
): { line?: number; column?: number } {
  const lineColMatch = message.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  if (lineColMatch) {
    return {
      line: Number.parseInt(lineColMatch[1], 10),
      column: Number.parseInt(lineColMatch[2], 10),
    };
  }

  const positionMatch = message.match(/position\s+(\d+)/i);
  if (positionMatch) {
    const offset = Number.parseInt(positionMatch[1], 10);
    if (!Number.isNaN(offset)) {
      return offsetToLineColumn(input, offset);
    }
  }

  // Modern V8 (Chrome / Node 20+) emits snippets like:
  // Unexpected token ']', ..."n": [1, 2,]\n}" is not valid JSON
  const snippetMatch = message.match(
    /Unexpected token '(.+?)',\s*(?:\.\.\.)?"([\s\S]+?)"(?:\.\.\.)?\s+is not valid JSON/,
  );
  if (snippetMatch) {
    const token = snippetMatch[1];
    const snippet = snippetMatch[2];
    const snippetIndex = input.indexOf(snippet);
    if (snippetIndex !== -1) {
      const tokenOffsetInSnippet = snippet.indexOf(token);
      const offset =
        tokenOffsetInSnippet !== -1
          ? snippetIndex + tokenOffsetInSnippet
          : snippetIndex;
      return offsetToLineColumn(input, offset);
    }
  }

  return {};
}

export function formatJson(
  input: string,
  options: JsonFormatterOptions = DEFAULT_JSON_OPTIONS,
): FormatResult {
  if (input.trim().length === 0) {
    return { ok: true, output: "", statusLabel: "Ready" };
  }

  try {
    const parsed: unknown = JSON.parse(input);
    const normalized = options.sortKeys ? sortJsonKeysDeep(parsed) : parsed;

    const output =
      options.mode === "minify"
        ? JSON.stringify(normalized)
        : JSON.stringify(normalized, null, resolveIndent(options.indent));

    const modeLabel = options.mode === "minify" ? "Minified" : "Valid JSON";
    const suffix = options.sortKeys ? " · Keys sorted" : "";

    return {
      ok: true,
      output,
      statusLabel: `${modeLabel}${suffix}`,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Invalid JSON syntax.";
    const location = parseJsonErrorLocation(input, message);

    return {
      ok: false,
      output: "",
      error: {
        message,
        ...location,
      },
    };
  }
}
