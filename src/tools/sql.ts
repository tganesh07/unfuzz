import { format as formatSqlQuery } from "sql-formatter";
import type {
  ExplicitSqlDialect,
  FormatResult,
  IndentOption,
  SqlDialect,
  SqlFormatterOptions,
  SqlKeywordCase,
} from "./types";

export const SQL_DIALECTS: ReadonlyArray<{ value: SqlDialect; label: string }> = [
  { value: "auto", label: "Auto-detect" },
  { value: "sql", label: "Standard SQL" },
  { value: "postgresql", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "tsql", label: "T-SQL (SQL Server)" },
  { value: "sqlite", label: "SQLite" },
  { value: "bigquery", label: "BigQuery" },
  { value: "plsql", label: "PL/SQL" },
];

export const SQL_KEYWORD_CASES: ReadonlyArray<{
  value: SqlKeywordCase;
  label: string;
}> = [
  { value: "upper", label: "UPPER" },
  { value: "lower", label: "lower" },
  { value: "preserve", label: "Keep" },
];

export const DEFAULT_SQL_OPTIONS: SqlFormatterOptions = {
  dialect: "auto",
  indent: "2",
  keywordCase: "upper",
};

export const SQL_SAMPLE_INPUT = `with recent_orders as (select o.id, o.customer_id, o.total_cents, o.created_at, row_number() over (partition by o.customer_id order by o.created_at desc) as rn from orders o where o.status in ('paid','shipped') and o.created_at >= current_date - interval '30 days') select c.id as customer_id, c.email, count(r.id) as order_count, round(sum(r.total_cents) / 100.0, 2) as revenue_usd from customers c inner join recent_orders r on r.customer_id = c.id where c.is_active = true group by c.id, c.email having sum(r.total_cents) > 10000 order by revenue_usd desc limit 25;`;

const FALLBACK_DIALECT_ORDER: ReadonlyArray<ExplicitSqlDialect> = [
  "tsql",
  "postgresql",
  "mysql",
  "bigquery",
  "sqlite",
  "plsql",
  "sql",
];

function stripSqlStringsAndComments(sql: string): string {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ")
    .replace(/'(?:''|[^'])*'/g, "''");
}

export function detectSqlDialect(input: string): ExplicitSqlDialect {
  const cleaned = stripSqlStringsAndComments(input);

  // T-SQL / SQL Server signals:
  // - Bracketed identifiers like [Database].[Schema].[Table], FROM [Orders], [Col Name]
  //   (excludes array indexing like arr[1] where an identifier char immediately precedes '[')
  // - Default-schema two-dot notation like [Database]..[Table] or Database..Table
  // - T-SQL clauses/functions (TOP, WITH (NOLOCK), DECLARE @var, NVARCHAR, GETDATE, APPLY, GO)
  if (
    /(?:^|[\s.,(=])\[[^\]\r\n]+\]/.test(cleaned) ||
    /(?:\[[^\]\r\n]+\]|\b[A-Za-z_]\w*)\.\.(?:\[[^\]\r\n]+\]|[A-Za-z_]\w*)/.test(
      cleaned,
    ) ||
    /\bSELECT\s+(?:DISTINCT\s+)?TOP\s*(?:\(\s*\d+\s*\)|\d+)\b/i.test(cleaned) ||
    /\bWITH\s*\(\s*NOLOCK\s*\)/i.test(cleaned) ||
    /\bDECLARE\s+@\w+/i.test(cleaned) ||
    /\b(?:NVARCHAR|NCHAR|GETDATE\s*\(|ISNULL\s*\(|CROSS\s+APPLY|OUTER\s+APPLY)\b/i.test(
      cleaned,
    ) ||
    /(?:^|\n)\s*GO\s*(?:\r?\n|$)/i.test(cleaned)
  ) {
    return "tsql";
  }

  // BigQuery: dotted identifiers inside backticks (`project.dataset.table`) or BigQuery functions
  if (
    /`[^`\s]+\.[^`\s]+`/.test(cleaned) ||
    /\b(?:SAFE_CAST\s*\(|STRUCT\s*<|ARRAY_AGG\s*\()/i.test(cleaned)
  ) {
    return "bigquery";
  }

  // MySQL: backtick-quoted identifiers or MySQL keywords
  if (
    /`[^`\r\n]+`/.test(cleaned) ||
    /\b(?:AUTO_INCREMENT|STRAIGHT_JOIN)\b/i.test(cleaned) ||
    /\bENGINE\s*=\s*\w+/i.test(cleaned)
  ) {
    return "mysql";
  }

  // PostgreSQL: :: casts, JSON operators, positional $1 params, ILIKE, JSONB, INTERVAL ''
  if (
    /::\s*[A-Za-z_]/.test(cleaned) ||
    /->>|->/.test(cleaned) ||
    /\$\d+\b/.test(cleaned) ||
    /\b(?:ILIKE|JSONB|RETURNING|DISTINCT\s+ON)\b/i.test(cleaned) ||
    /\bINTERVAL\s+''/i.test(cleaned)
  ) {
    return "postgresql";
  }

  // PL/SQL (Oracle)
  if (
    /\b(?:VARCHAR2|ROWNUM|SYSDATE|CONNECT\s+BY)\b/i.test(cleaned) ||
    /\bNVL\s*\(/i.test(cleaned) ||
    /\bFROM\s+DUAL\b/i.test(cleaned) ||
    /:=/.test(cleaned)
  ) {
    return "plsql";
  }

  // SQLite
  if (/\b(?:AUTOINCREMENT|PRAGMA|WITHOUT\s+ROWID|GLOB)\b/i.test(cleaned)) {
    return "sqlite";
  }

  return "sql";
}

function getDialectLabel(dialect: ExplicitSqlDialect): string {
  return SQL_DIALECTS.find((d) => d.value === dialect)?.label ?? dialect;
}

function resolveIndentConfig(indent: IndentOption): {
  tabWidth: number;
  useTabs: boolean;
} {
  if (indent === "tab") {
    return { tabWidth: 2, useTabs: true };
  }
  return { tabWidth: indent === "4" ? 4 : 2, useTabs: false };
}

function parseSqlErrorPosition(message: string): {
  line?: number;
  column?: number;
} {
  const match = message.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  if (!match) {
    return {};
  }
  return {
    line: Number.parseInt(match[1], 10),
    column: Number.parseInt(match[2], 10),
  };
}

export function formatSql(
  input: string,
  options: SqlFormatterOptions = DEFAULT_SQL_OPTIONS,
): FormatResult {
  if (input.trim().length === 0) {
    return { ok: true, output: "", statusLabel: "Ready" };
  }

  const { tabWidth, useTabs } = resolveIndentConfig(options.indent);
  const detected = detectSqlDialect(input);
  const isAuto = options.dialect === "auto";
  const primaryDialect: ExplicitSqlDialect =
    options.dialect === "auto" ? detected : options.dialect;

  const tryFormat = (dialect: ExplicitSqlDialect): string =>
    formatSqlQuery(input, {
      language: dialect,
      tabWidth,
      useTabs,
      keywordCase: options.keywordCase,
    });

  let primaryError: unknown;
  try {
    const formatted = tryFormat(primaryDialect);
    const label = getDialectLabel(primaryDialect);
    return {
      ok: true,
      output: formatted,
      statusLabel: isAuto ? `Formatted · ${label} (Auto)` : `Formatted · ${label}`,
    };
  } catch (err) {
    primaryError = err;
  }

  // Resilient fallback across dialects (e.g., SQL Server [Database].[Schema].[Table]
  // pasted while PostgreSQL or Standard SQL is selected). Genuine syntax errors such
  // as unterminated strings or unmatched parentheses still fail across all dialects.
  const candidates: ExplicitSqlDialect[] = [];
  if (detected !== primaryDialect) {
    candidates.push(detected);
  }
  for (const dialect of FALLBACK_DIALECT_ORDER) {
    if (dialect !== primaryDialect && !candidates.includes(dialect)) {
      candidates.push(dialect);
    }
  }

  for (const fallbackDialect of candidates) {
    try {
      const formatted = tryFormat(fallbackDialect);
      const label = getDialectLabel(fallbackDialect);
      return {
        ok: true,
        output: formatted,
        statusLabel: isAuto
          ? `Formatted · ${label} (Auto)`
          : `Formatted · ${label} (auto-fallback)`,
      };
    } catch {
      // Try next dialect
    }
  }

  const rawMessage =
    primaryError instanceof Error
      ? primaryError.message
      : "Unable to format SQL input.";
  const cleanMessage = rawMessage.split("\n")[0]?.trim() || rawMessage;
  const pos = parseSqlErrorPosition(rawMessage);

  return {
    ok: false,
    output: "",
    error: {
      message: cleanMessage,
      ...pos,
    },
  };
}
