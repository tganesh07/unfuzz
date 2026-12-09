import { format as formatSqlQuery } from "sql-formatter";
import type {
  FormatResult,
  IndentOption,
  SqlDialect,
  SqlFormatterOptions,
  SqlKeywordCase,
} from "./types";

export const SQL_DIALECTS: ReadonlyArray<{ value: SqlDialect; label: string }> = [
  { value: "sql", label: "Standard SQL" },
  { value: "postgresql", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "tsql", label: "T-SQL" },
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
  dialect: "postgresql",
  indent: "2",
  keywordCase: "upper",
};

export const SQL_SAMPLE_INPUT = `with recent_orders as (select o.id, o.customer_id, o.total_cents, o.created_at, row_number() over (partition by o.customer_id order by o.created_at desc) as rn from orders o where o.status in ('paid','shipped') and o.created_at >= current_date - interval '30 days') select c.id as customer_id, c.email, count(r.id) as order_count, round(sum(r.total_cents) / 100.0, 2) as revenue_usd from customers c inner join recent_orders r on r.customer_id = c.id where c.is_active = true group by c.id, c.email having sum(r.total_cents) > 10000 order by revenue_usd desc limit 25;`;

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

  try {
    const { tabWidth, useTabs } = resolveIndentConfig(options.indent);
    const formatted = formatSqlQuery(input, {
      language: options.dialect,
      tabWidth,
      useTabs,
      keywordCase: options.keywordCase,
    });

    const dialectMeta = SQL_DIALECTS.find((d) => d.value === options.dialect);
    return {
      ok: true,
      output: formatted,
      statusLabel: `Formatted · ${dialectMeta?.label ?? options.dialect}`,
    };
  } catch (err) {
    const rawMessage =
      err instanceof Error ? err.message : "Unable to format SQL input.";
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
}
