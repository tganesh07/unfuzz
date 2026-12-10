import { createTwoFilesPatch, diffArrays, diffWordsWithSpace } from "diff";
import { formatJson } from "./json";
import { detectSqlDialect, formatSql } from "./sql";
import type {
  CompareFormatMode,
  CompareOptions,
  DetectedCompareFormat,
  FormatResult,
} from "./types";
import { formatXml } from "./xml";

export const COMPARE_FORMATS: ReadonlyArray<{
  value: CompareFormatMode;
  label: string;
}> = [
  { value: "auto", label: "Auto-sense" },
  { value: "sql", label: "SQL" },
  { value: "json", label: "JSON" },
  { value: "xml", label: "XML" },
  { value: "text", label: "Plain Text" },
];

export const DEFAULT_COMPARE_OPTIONS: CompareOptions = {
  formatMode: "auto",
  autoFormat: true,
  ignoreWhitespace: false,
  ignoreCase: false,
  sortJsonKeys: true,
  changesOnly: false,
  viewMode: "split",
};

export interface CompareSamplePair {
  id: "sql" | "json" | "xml";
  label: string;
  left: string;
  right: string;
}

export const COMPARE_SAMPLES: ReadonlyArray<CompareSamplePair> = [
  {
    id: "sql",
    label: "SQL",
    left: `with recent_orders as (select o.id, o.customer_id, o.total_cents, o.created_at from [SalesDB].[dbo].[Orders] o where o.status in ('paid','shipped') and o.created_at >= '2026-01-01') select c.id as customer_id, c.email, count(r.id) as order_count, sum(r.total_cents) / 100.0 as revenue_usd from [SalesDB].[dbo].[Customers] c inner join recent_orders r on r.customer_id = c.id where c.is_active = 1 group by c.id, c.email having sum(r.total_cents) > 10000 order by revenue_usd desc;`,
    right: `with recent_orders as (select o.id, o.customer_id, o.total_cents, o.tax_cents, o.created_at from [SalesDB].[dbo].[Orders] o with (nolock) where o.status in ('paid','shipped','delivered') and o.created_at >= '2026-06-01') select c.id as customer_id, c.email, c.tier, count(r.id) as order_count, sum(r.total_cents + r.tax_cents) / 100.0 as gross_revenue_usd from [SalesDB].[dbo].[Customers] c left join recent_orders r on r.customer_id = c.id where c.is_active = 1 group by c.id, c.email, c.tier having sum(r.total_cents) > 25000 order by gross_revenue_usd desc;`,
  },
  {
    id: "json",
    label: "JSON",
    left: `{"version":"1.0.0","service":"byte-beauty","privacy":{"storage":"none","telemetry":false,"clientSideOnly":true},"limits":{"maxPayloadMb":10,"timeoutMs":5000},"features":["sql","json","xml","url"]}`,
    right: `{"service":"byte-beauty","version":"1.1.0","features":["sql","json","xml","url","compare"],"limits":{"maxPayloadMb":25,"timeoutMs":5000},"privacy":{"clientSideOnly":true,"telemetry":false,"storage":"none"}}`,
  },
  {
    id: "xml",
    label: "XML",
    left: `<?xml version="1.0" encoding="UTF-8"?><catalog env="staging"><service id="bb-01"><name>Byte Beauty</name><timeout unit="ms">5000</timeout><tools><tool slug="sql-formatter" enabled="true"/><tool slug="json-formatter" enabled="true"/></tools></service></catalog>`,
    right: `<?xml version="1.0" encoding="UTF-8"?><catalog env="production"><service id="bb-01"><name>Byte Beauty</name><timeout unit="ms">3000</timeout><tools><tool slug="sql-formatter" enabled="true"/><tool slug="json-formatter" enabled="true"/><tool slug="string-compare" enabled="true"/></tools></service></catalog>`,
  },
];

export const DEFAULT_COMPARE_SAMPLE = COMPARE_SAMPLES[0];

export interface DiffTokenSegment {
  text: string;
  changed: boolean;
}

export type DiffRowKind = "equal" | "add" | "remove" | "modify";

export interface SplitDiffRow {
  kind: DiffRowKind;
  leftLineNumber: number | null;
  rightLineNumber: number | null;
  leftText: string | null;
  rightText: string | null;
  leftSegments?: DiffTokenSegment[];
  rightSegments?: DiffTokenSegment[];
  hunkIndex: number | null;
}

export interface UnifiedDiffRow {
  kind: "equal" | "add" | "remove";
  leftLineNumber: number | null;
  rightLineNumber: number | null;
  text: string;
  segments?: DiffTokenSegment[];
  hunkIndex: number | null;
}

export type DisplaySplitItem =
  | { type: "row"; row: SplitDiffRow; index: number }
  | { type: "collapsed"; count: number; id: string };

export type DisplayUnifiedItem =
  | { type: "row"; row: UnifiedDiffRow; index: number }
  | { type: "collapsed"; count: number; id: string };

export interface CompareStats {
  additions: number;
  deletions: number;
  modifications: number;
  unchanged: number;
  hunks: number;
  identical: boolean;
}

export interface CompareResult {
  detectedFormat: DetectedCompareFormat;
  effectiveFormat: DetectedCompareFormat;
  formatLabel: string;
  leftFormatted: string;
  rightFormatted: string;
  leftWasFormatted: boolean;
  rightWasFormatted: boolean;
  leftFormatNote: string | null;
  rightFormatNote: string | null;
  splitRows: SplitDiffRow[];
  unifiedRows: UnifiedDiffRow[];
  unifiedPatch: string;
  stats: CompareStats;
}

const MAX_INLINE_DIFF_CHARS = 4000;

function normalizeNewlines(value: string): string {
  return value.replace(/\r\n?/g, "\n");
}

function stripSqlCommentsAndStrings(sql: string): string {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ")
    .replace(/'(?:''|[^'])*'/g, "''");
}

function looksLikeSql(text: string): boolean {
  const cleaned = stripSqlCommentsAndStrings(text).trim();
  if (cleaned.length < 8) {
    return false;
  }

  const hasStatementStarter =
    /\b(?:SELECT|WITH|INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+(?:OR\s+REPLACE\s+)?(?:TABLE|VIEW|INDEX|PROCEDURE|FUNCTION)|ALTER\s+TABLE|DROP\s+(?:TABLE|VIEW)|MERGE\s+INTO|DECLARE\s+@)\b/i.test(
      cleaned,
    );
  if (!hasStatementStarter) {
    return false;
  }

  const hasSqlClause =
    /\b(?:FROM|INTO|SET|VALUES|JOIN|WHERE|GROUP\s+BY|ORDER\s+BY|HAVING|UNION|LIMIT|TOP|TABLE|VIEW|PROCEDURE|SELECT)\b/i.test(
      cleaned,
    );
  return hasSqlClause;
}

export function detectContentFormat(text: string): DetectedCompareFormat {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return "text";
  }

  // 1. JSON object or array
  if (
    (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]"))
  ) {
    try {
      JSON.parse(trimmed);
      return "json";
    } catch {
      // Not valid JSON — continue checking other formats
    }
  }

  // 2. XML document
  if (
    (trimmed.startsWith("<?xml") || /^<[A-Za-z_][\w:.-]*/.test(trimmed)) &&
    trimmed.endsWith(">")
  ) {
    const xmlCheck = formatXml(trimmed, {
      mode: "prettify",
      indent: "2",
      inlineText: true,
    });
    if (xmlCheck.ok) {
      return "xml";
    }
  }

  // 3. SQL query / script
  if (looksLikeSql(trimmed)) {
    const sqlCheck = formatSql(trimmed, {
      dialect: "auto",
      indent: "2",
      keywordCase: "upper",
    });
    if (sqlCheck.ok) {
      return "sql";
    }
  }

  return "text";
}

export function detectPairedFormat(
  left: string,
  right: string,
): DetectedCompareFormat {
  const leftFmt = detectContentFormat(left);
  const rightFmt = detectContentFormat(right);

  if (leftFmt === rightFmt) {
    return leftFmt;
  }
  if (leftFmt !== "text") {
    return leftFmt;
  }
  return rightFmt;
}

function formatForCompare(
  raw: string,
  format: DetectedCompareFormat,
  options: CompareOptions,
): { text: string; formatted: boolean; note: string | null } {
  const normalized = normalizeNewlines(raw);
  if (!options.autoFormat || format === "text" || normalized.trim().length === 0) {
    return { text: normalized, formatted: false, note: null };
  }

  if (format === "json") {
    const res = formatJson(normalized, {
      mode: "prettify",
      indent: "2",
      sortKeys: options.sortJsonKeys,
    });
    if (res.ok) {
      return { text: res.output, formatted: true, note: null };
    }
    return {
      text: normalized,
      formatted: false,
      note: `Could not auto-format as JSON (${res.error.message}); comparing raw text.`,
    };
  }

  if (format === "xml") {
    const res = formatXml(normalized, {
      mode: "prettify",
      indent: "2",
      inlineText: true,
    });
    if (res.ok) {
      return { text: res.output, formatted: true, note: null };
    }
    return {
      text: normalized,
      formatted: false,
      note: `Could not auto-format as XML (${res.error.message}); comparing raw text.`,
    };
  }

  const res = formatSql(normalized, {
    dialect: "auto",
    indent: "2",
    keywordCase: "upper",
  });
  if (res.ok) {
    return { text: res.output, formatted: true, note: null };
  }
  return {
    text: normalized,
    formatted: false,
    note: `Could not auto-format as SQL (${res.error.message}); comparing raw text.`,
  };
}

function splitLines(value: string): string[] {
  if (value.length === 0) {
    return [];
  }
  return value.split("\n");
}

function normalizeForComparison(
  line: string,
  ignoreWhitespace: boolean,
  ignoreCase: boolean,
): string {
  let out = line;
  if (ignoreWhitespace) {
    out = out.trim().replace(/[ \t]+/g, " ");
  }
  if (ignoreCase) {
    out = out.toLowerCase();
  }
  return out;
}

function computeInlineSegments(
  leftLine: string,
  rightLine: string,
  ignoreCase: boolean,
): {
  leftSegments: DiffTokenSegment[];
  rightSegments: DiffTokenSegment[];
} {
  if (
    leftLine.length + rightLine.length > MAX_INLINE_DIFF_CHARS ||
    leftLine === rightLine
  ) {
    return {
      leftSegments: [{ text: leftLine, changed: leftLine !== rightLine }],
      rightSegments: [{ text: rightLine, changed: leftLine !== rightLine }],
    };
  }

  const parts = diffWordsWithSpace(leftLine, rightLine, { ignoreCase });
  const leftSegments: DiffTokenSegment[] = [];
  const rightSegments: DiffTokenSegment[] = [];

  for (const part of parts) {
    if (part.removed) {
      leftSegments.push({ text: part.value, changed: true });
    } else if (part.added) {
      rightSegments.push({ text: part.value, changed: true });
    } else {
      leftSegments.push({ text: part.value, changed: false });
      rightSegments.push({ text: part.value, changed: false });
    }
  }

  return { leftSegments, rightSegments };
}

function getFormatBadgeLabel(
  format: DetectedCompareFormat,
  isAuto: boolean,
  autoFormat: boolean,
  sampleText: string,
): string {
  const formatNames: Record<DetectedCompareFormat, string> = {
    sql: "SQL",
    json: "JSON",
    xml: "XML",
    text: "Plain Text",
  };

  let detail = formatNames[format];
  if (format === "sql" && sampleText.trim().length > 0) {
    const dialect = detectSqlDialect(sampleText);
    const dialectTag =
      dialect === "tsql"
        ? "T-SQL"
        : dialect === "postgresql"
          ? "PostgreSQL"
          : dialect === "mysql"
            ? "MySQL"
            : dialect === "bigquery"
              ? "BigQuery"
              : dialect === "plsql"
                ? "PL/SQL"
                : dialect === "sqlite"
                  ? "SQLite"
                  : "Standard SQL";
    detail = `SQL · ${dialectTag}`;
  }

  if (format === "text") {
    return isAuto ? "Plain Text (Auto)" : "Plain Text";
  }
  if (!autoFormat) {
    return `${detail} · Raw`;
  }
  return isAuto ? `Auto-formatted · ${detail}` : `Formatted · ${detail}`;
}

export function computeCompareResult(
  leftInput: string,
  rightInput: string,
  options: CompareOptions = DEFAULT_COMPARE_OPTIONS,
): CompareResult {
  const detectedFormat = detectPairedFormat(leftInput, rightInput);
  const effectiveFormat: DetectedCompareFormat =
    options.formatMode === "auto" ? detectedFormat : options.formatMode;

  const leftPrep = formatForCompare(leftInput, effectiveFormat, options);
  const rightPrep = formatForCompare(rightInput, effectiveFormat, options);

  const leftLines = splitLines(leftPrep.text);
  const rightLines = splitLines(rightPrep.text);

  const changes = diffArrays(leftLines, rightLines, {
    comparator: (left, right) =>
      normalizeForComparison(
        left,
        options.ignoreWhitespace,
        options.ignoreCase,
      ) ===
      normalizeForComparison(
        right,
        options.ignoreWhitespace,
        options.ignoreCase,
      ),
  });

  const splitRows: SplitDiffRow[] = [];
  const unifiedRows: UnifiedDiffRow[] = [];

  let leftLine = 1;
  let rightLine = 1;
  let additions = 0;
  let deletions = 0;
  let modifications = 0;
  let unchanged = 0;
  let hunkCount = 0;

  for (let i = 0; i < changes.length; i += 1) {
    const current = changes[i];
    const next = changes[i + 1];

    // Pair adjacent remove + add blocks into side-by-side modified lines with inline diffs
    if (current.removed && next?.added) {
      const removedLines = current.value;
      const addedLines = next.value;
      const pairedCount = Math.min(removedLines.length, addedLines.length);
      const hunkIndex = hunkCount;
      hunkCount += 1;

      for (let j = 0; j < pairedCount; j += 1) {
        const lText = removedLines[j];
        const rText = addedLines[j];
        const { leftSegments, rightSegments } = computeInlineSegments(
          lText,
          rText,
          options.ignoreCase,
        );

        splitRows.push({
          kind: "modify",
          leftLineNumber: leftLine,
          rightLineNumber: rightLine,
          leftText: lText,
          rightText: rText,
          leftSegments,
          rightSegments,
          hunkIndex,
        });

        unifiedRows.push({
          kind: "remove",
          leftLineNumber: leftLine,
          rightLineNumber: null,
          text: lText,
          segments: leftSegments,
          hunkIndex,
        });
        unifiedRows.push({
          kind: "add",
          leftLineNumber: null,
          rightLineNumber: rightLine,
          text: rText,
          segments: rightSegments,
          hunkIndex,
        });

        leftLine += 1;
        rightLine += 1;
        modifications += 1;
      }

      for (let j = pairedCount; j < removedLines.length; j += 1) {
        const lText = removedLines[j];
        splitRows.push({
          kind: "remove",
          leftLineNumber: leftLine,
          rightLineNumber: null,
          leftText: lText,
          rightText: null,
          hunkIndex,
        });
        unifiedRows.push({
          kind: "remove",
          leftLineNumber: leftLine,
          rightLineNumber: null,
          text: lText,
          hunkIndex,
        });
        leftLine += 1;
        deletions += 1;
      }

      for (let j = pairedCount; j < addedLines.length; j += 1) {
        const rText = addedLines[j];
        splitRows.push({
          kind: "add",
          leftLineNumber: null,
          rightLineNumber: rightLine,
          leftText: null,
          rightText: rText,
          hunkIndex,
        });
        unifiedRows.push({
          kind: "add",
          leftLineNumber: null,
          rightLineNumber: rightLine,
          text: rText,
          hunkIndex,
        });
        rightLine += 1;
        additions += 1;
      }

      i += 1; // consumed next
      continue;
    }

    if (current.removed) {
      const removedLines = current.value;
      const hunkIndex = hunkCount;
      hunkCount += 1;

      for (const lText of removedLines) {
        splitRows.push({
          kind: "remove",
          leftLineNumber: leftLine,
          rightLineNumber: null,
          leftText: lText,
          rightText: null,
          hunkIndex,
        });
        unifiedRows.push({
          kind: "remove",
          leftLineNumber: leftLine,
          rightLineNumber: null,
          text: lText,
          hunkIndex,
        });
        leftLine += 1;
        deletions += 1;
      }
      continue;
    }

    if (current.added) {
      const addedLines = current.value;
      const hunkIndex = hunkCount;
      hunkCount += 1;

      for (const rText of addedLines) {
        splitRows.push({
          kind: "add",
          leftLineNumber: null,
          rightLineNumber: rightLine,
          leftText: null,
          rightText: rText,
          hunkIndex,
        });
        unifiedRows.push({
          kind: "add",
          leftLineNumber: null,
          rightLineNumber: rightLine,
          text: rText,
          hunkIndex,
        });
        rightLine += 1;
        additions += 1;
      }
      continue;
    }

    const equalLines = current.value;
    for (const text of equalLines) {
      splitRows.push({
        kind: "equal",
        leftLineNumber: leftLine,
        rightLineNumber: rightLine,
        leftText: text,
        rightText: text,
        hunkIndex: null,
      });
      unifiedRows.push({
        kind: "equal",
        leftLineNumber: leftLine,
        rightLineNumber: rightLine,
        text,
        hunkIndex: null,
      });
      leftLine += 1;
      rightLine += 1;
      unchanged += 1;
    }
  }

  const identical = additions === 0 && deletions === 0 && modifications === 0;
  const unifiedPatch = identical
    ? ""
    : createTwoFilesPatch(
        "original",
        "modified",
        leftPrep.text.endsWith("\n") || leftPrep.text.length === 0
          ? leftPrep.text
          : `${leftPrep.text}\n`,
        rightPrep.text.endsWith("\n") || rightPrep.text.length === 0
          ? rightPrep.text
          : `${rightPrep.text}\n`,
      );

  return {
    detectedFormat,
    effectiveFormat,
    formatLabel: getFormatBadgeLabel(
      effectiveFormat,
      options.formatMode === "auto",
      options.autoFormat,
      leftPrep.text || rightPrep.text,
    ),
    leftFormatted: leftPrep.text,
    rightFormatted: rightPrep.text,
    leftWasFormatted: leftPrep.formatted,
    rightWasFormatted: rightPrep.formatted,
    leftFormatNote: leftPrep.note,
    rightFormatNote: rightPrep.note,
    splitRows,
    unifiedRows,
    unifiedPatch,
    stats: {
      additions,
      deletions,
      modifications,
      unchanged,
      hunks: hunkCount,
      identical,
    },
  };
}

export function collapseSplitRows(
  rows: ReadonlyArray<SplitDiffRow>,
  contextLines = 3,
): DisplaySplitItem[] {
  const total = rows.length;
  if (total === 0) {
    return [];
  }

  const visible = new Array<boolean>(total).fill(false);
  for (let i = 0; i < total; i += 1) {
    if (rows[i].kind !== "equal") {
      const start = Math.max(0, i - contextLines);
      const end = Math.min(total - 1, i + contextLines);
      for (let j = start; j <= end; j += 1) {
        visible[j] = true;
      }
    }
  }

  const items: DisplaySplitItem[] = [];
  let hiddenRun = 0;

  for (let i = 0; i < total; i += 1) {
    if (visible[i]) {
      if (hiddenRun > 0) {
        items.push({
          type: "collapsed",
          count: hiddenRun,
          id: `collapsed-split-${i - hiddenRun}`,
        });
        hiddenRun = 0;
      }
      items.push({ type: "row", row: rows[i], index: i });
    } else {
      hiddenRun += 1;
    }
  }

  if (hiddenRun > 0) {
    items.push({
      type: "collapsed",
      count: hiddenRun,
      id: `collapsed-split-${total - hiddenRun}`,
    });
  }

  return items;
}

export function collapseUnifiedRows(
  rows: ReadonlyArray<UnifiedDiffRow>,
  contextLines = 3,
): DisplayUnifiedItem[] {
  const total = rows.length;
  if (total === 0) {
    return [];
  }

  const visible = new Array<boolean>(total).fill(false);
  for (let i = 0; i < total; i += 1) {
    if (rows[i].kind !== "equal") {
      const start = Math.max(0, i - contextLines);
      const end = Math.min(total - 1, i + contextLines);
      for (let j = start; j <= end; j += 1) {
        visible[j] = true;
      }
    }
  }

  const items: DisplayUnifiedItem[] = [];
  let hiddenRun = 0;

  for (let i = 0; i < total; i += 1) {
    if (visible[i]) {
      if (hiddenRun > 0) {
        items.push({
          type: "collapsed",
          count: hiddenRun,
          id: `collapsed-unified-${i - hiddenRun}`,
        });
        hiddenRun = 0;
      }
      items.push({ type: "row", row: rows[i], index: i });
    } else {
      hiddenRun += 1;
    }
  }

  if (hiddenRun > 0) {
    items.push({
      type: "collapsed",
      count: hiddenRun,
      id: `collapsed-unified-${total - hiddenRun}`,
    });
  }

  return items;
}

export function runComparePreview(
  input: string,
  options: CompareOptions = DEFAULT_COMPARE_OPTIONS,
): FormatResult {
  const res = computeCompareResult(input, input, options);
  return {
    ok: true,
    output: res.leftFormatted,
    statusLabel: res.formatLabel,
  };
}
