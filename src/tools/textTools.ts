import type {
  FormatResult,
  TextCaseMode,
  TextOutputFormat,
  TextSortMode,
  TextToolsOptions,
} from "./types";

export const TEXT_TOOLS_SAMPLE_INPUT = `  ord_10042
ord_10008
ord_10042

  ord_10019
ord_10003
ord_10019
ord_10099  `;

export const DEFAULT_TEXT_TOOLS_OPTIONS: TextToolsOptions = {
  splitMode: "newline",
  trim: true,
  removeEmpty: true,
  deduplicate: true,
  caseSensitiveDedupe: true,
  sortMode: "natural",
  caseMode: "keep",
  outputFormat: "sql-in-string",
};

export interface TextTransformStats {
  inputCount: number;
  outputCount: number;
  removedEmpty: number;
  removedDuplicates: number;
}

export interface TextTransformResult {
  output: string;
  items: string[];
  stats: TextTransformStats;
}

function splitWords(value: string): string[] {
  // Handle camelCase, PascalCase, snake_case, kebab-case, spaces
  const spaced = value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/[_\-\s./]+/g, " ")
    .trim();
  if (!spaced) return [];
  return spaced.split(/\s+/);
}

export function applyCaseTransform(value: string, mode: TextCaseMode): string {
  switch (mode) {
    case "keep":
      return value;
    case "lower":
      return value.toLowerCase();
    case "upper":
      return value.toUpperCase();
    case "title":
      return value.replace(
        /\w\S*/g,
        (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
      );
    case "camel": {
      const words = splitWords(value);
      return words
        .map((w, i) =>
          i === 0
            ? w.toLowerCase()
            : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
        )
        .join("");
    }
    case "pascal": {
      const words = splitWords(value);
      return words
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join("");
    }
    case "snake":
      return splitWords(value)
        .map((w) => w.toLowerCase())
        .join("_");
    case "kebab":
      return splitWords(value)
        .map((w) => w.toLowerCase())
        .join("-");
  }
}

function escapeSqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatItemsOutput(items: string[], format: TextOutputFormat): string {
  if (items.length === 0) {
    return "";
  }

  switch (format) {
    case "lines":
      return items.join("\n");
    case "sql-in-string": {
      const quoted = items.map(escapeSqlString);
      if (quoted.length <= 5) {
        return `IN (${quoted.join(", ")})`;
      }
      return `IN (\n  ${quoted.join(",\n  ")}\n)`;
    }
    case "sql-in-number": {
      const formatted = items.map((item) =>
        /^[+-]?\d+(\.\d+)?$/.test(item) ? item : escapeSqlString(item),
      );
      if (formatted.length <= 8) {
        return `IN (${formatted.join(", ")})`;
      }
      return `IN (\n  ${formatted.join(",\n  ")}\n)`;
    }
    case "quoted-lines":
      return items.map((item) => escapeSqlString(item)).join(",\n");
    case "json-array":
      return JSON.stringify(items, null, 2);
    case "csv":
      return items.map(escapeCsvCell).join(", ");
  }
}

function sortItems(items: string[], sortMode: TextSortMode): string[] {
  if (sortMode === "none") {
    return items;
  }
  const copy = [...items];
  switch (sortMode) {
    case "asc":
      return copy.sort((a, b) => a.localeCompare(b));
    case "desc":
      return copy.sort((a, b) => b.localeCompare(a));
    case "natural":
      return copy.sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }),
      );
    case "length":
      return copy.sort((a, b) => a.length - b.length || a.localeCompare(b));
  }
}

export function transformTextList(
  input: string,
  options: TextToolsOptions = DEFAULT_TEXT_TOOLS_OPTIONS,
): TextTransformResult {
  if (!input) {
    return {
      output: "",
      items: [],
      stats: {
        inputCount: 0,
        outputCount: 0,
        removedEmpty: 0,
        removedDuplicates: 0,
      },
    };
  }

  const normalized = input.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rawItems =
    options.splitMode === "smart"
      ? normalized.split(/[\n,;\t]+/)
      : normalized.split("\n");

  const inputCount = rawItems.length;

  let items = options.trim ? rawItems.map((line) => line.trim()) : [...rawItems];

  let removedEmpty = 0;
  if (options.removeEmpty) {
    const filtered: string[] = [];
    for (const item of items) {
      if (item.length === 0) {
        removedEmpty += 1;
      } else {
        filtered.push(item);
      }
    }
    items = filtered;
  }

  if (options.caseMode !== "keep") {
    items = items.map((item) => applyCaseTransform(item, options.caseMode));
  }

  let removedDuplicates = 0;
  if (options.deduplicate) {
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const item of items) {
      const key = options.caseSensitiveDedupe ? item : item.toLowerCase();
      if (seen.has(key)) {
        removedDuplicates += 1;
      } else {
        seen.add(key);
        unique.push(item);
      }
    }
    items = unique;
  }

  items = sortItems(items, options.sortMode);

  return {
    output: formatItemsOutput(items, options.outputFormat),
    items,
    stats: {
      inputCount,
      outputCount: items.length,
      removedEmpty,
      removedDuplicates,
    },
  };
}

export function runTextToolsPreview(
  input: string,
  options: TextToolsOptions = DEFAULT_TEXT_TOOLS_OPTIONS,
): FormatResult {
  const result = transformTextList(input, options);
  return {
    ok: true,
    output: result.output,
    statusLabel: `${result.stats.outputCount} items`,
  };
}
