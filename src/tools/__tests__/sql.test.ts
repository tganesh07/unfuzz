import { describe, expect, it } from "vitest";
import {
  DEFAULT_SQL_OPTIONS,
  detectSqlDialect,
  formatSql,
  SQL_DIALECTS,
  SQL_SAMPLE_INPUT,
} from "../sql";
import type { ExplicitSqlDialect } from "../types";

describe("formatSql", () => {
  it("returns empty output for empty or whitespace-only input", () => {
    expect(formatSql("")).toEqual({
      ok: true,
      output: "",
      statusLabel: "Ready",
    });
    expect(formatSql("   \n\t  ")).toEqual({
      ok: true,
      output: "",
      statusLabel: "Ready",
    });
  });

  it("formats the sample query with default auto-detect options", () => {
    const result = formatSql(SQL_SAMPLE_INPUT, DEFAULT_SQL_OPTIONS);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.output).toContain("WITH");
      expect(result.output).toContain("SELECT");
      expect(result.output).toContain("INNER JOIN");
      expect(result.output.split("\n").length).toBeGreaterThan(10);
      expect(result.statusLabel).toContain("PostgreSQL");
    }
  });

  it("supports Auto-detect plus all 7 explicit SQL dialects", () => {
    const dialectQueries: Record<ExplicitSqlDialect, string> = {
      sql: "select id, name from users where active = 1;",
      postgresql: "select data->>'name' as name from events where id = $1;",
      mysql: "select `id`, `name` from `users` limit 10 offset 5;",
      tsql: "select top 10 [id], [name] from [dbo].[users];",
      sqlite: "select id, name from users where name glob 'a*';",
      bigquery: "select id, name from `project.dataset.users` limit 10;",
      plsql: "select id, name from users where rownum <= 10;",
    };

    expect(SQL_DIALECTS).toHaveLength(8);
    expect(SQL_DIALECTS[0]?.value).toBe("auto");

    for (const dialect of Object.keys(dialectQueries) as ExplicitSqlDialect[]) {
      const result = formatSql(dialectQueries[dialect], {
        dialect,
        indent: "2",
        keywordCase: "upper",
      });
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.output).toContain("SELECT");
      }
    }
  });

  it("handles all SQL Server multipart naming conventions (bracketed, unbracketed, mixed, two-dot, 4-part)", () => {
    const sqlServerQueries = [
      "select * from [Database].[Schema].[Table]",
      "select * from Database.Schema.Table",
      "select * from [Database].Schema.[Table]",
      "select * from Database.[Schema].Table",
      "select * from [Database]..[Table]",
      "select * from Database..Table",
      "select * from [Server].[Database].[Schema].[Table]",
      "select [a].[Col Name], b.OtherCol from [MyDb].[dbo].[Orders] a with (nolock) join dbo.Customers b on a.[Customer Id] = b.Id",
    ];

    for (const query of sqlServerQueries) {
      // Works in default Auto-detect mode
      const autoRes = formatSql(query, DEFAULT_SQL_OPTIONS);
      expect(autoRes.ok).toBe(true);
      if (autoRes.ok) {
        expect(autoRes.output).toContain("SELECT");
        expect(autoRes.output).toContain("FROM");
      }

      // Also recovers cleanly even if user left PostgreSQL or Standard SQL selected
      const pgFallback = formatSql(query, {
        dialect: "postgresql",
        indent: "2",
        keywordCase: "upper",
      });
      expect(pgFallback.ok).toBe(true);

      const stdFallback = formatSql(query, {
        dialect: "sql",
        indent: "2",
        keywordCase: "upper",
      });
      expect(stdFallback.ok).toBe(true);
    }
  });

  it("detects dialects accurately without confusing PostgreSQL array indexing or strings for T-SQL brackets", () => {
    expect(
      detectSqlDialect("SELECT * FROM [Database].[Schema].[Table]"),
    ).toBe("tsql");
    expect(
      detectSqlDialect("SELECT * FROM Database..Orders"),
    ).toBe("tsql");
    expect(
      detectSqlDialect(
        "SELECT tags[1], data->>'name', id::text FROM posts WHERE label = '[not-tsql]'",
      ),
    ).toBe("postgresql");
    expect(
      detectSqlDialect("SELECT * FROM `my_project.analytics.events` LIMIT 5"),
    ).toBe("bigquery");
    expect(
      detectSqlDialect("SELECT `id`, `name` FROM `users` LIMIT 5"),
    ).toBe("mysql");
    expect(
      detectSqlDialect("SELECT SYSDATE FROM DUAL WHERE ROWNUM <= 5"),
    ).toBe("plsql");
  });

  it("respects 2-space, 4-space, and tab indentation", () => {
    const query = "select id, email from users where active = true;";

    const twoSpace = formatSql(query, {
      dialect: "sql",
      indent: "2",
      keywordCase: "upper",
    });
    const fourSpace = formatSql(query, {
      dialect: "sql",
      indent: "4",
      keywordCase: "upper",
    });
    const tabbed = formatSql(query, {
      dialect: "sql",
      indent: "tab",
      keywordCase: "upper",
    });

    expect(twoSpace.ok && twoSpace.output).toContain("\n  id,");
    expect(fourSpace.ok && fourSpace.output).toContain("\n    id,");
    expect(tabbed.ok && tabbed.output).toContain("\n\tid,");
  });

  it("respects UPPER, lower, and Keep keyword casing", () => {
    const query = "SeLeCt id FrOm users WhErE active = 1;";

    const upper = formatSql(query, {
      dialect: "sql",
      indent: "2",
      keywordCase: "upper",
    });
    const lower = formatSql(query, {
      dialect: "sql",
      indent: "2",
      keywordCase: "lower",
    });
    const preserve = formatSql(query, {
      dialect: "sql",
      indent: "2",
      keywordCase: "preserve",
    });

    expect(upper.ok && upper.output).toContain("SELECT");
    expect(upper.ok && upper.output).toContain("FROM");

    expect(lower.ok && lower.output).toContain("select");
    expect(lower.ok && lower.output).toContain("from");

    expect(preserve.ok && preserve.output).toContain("SeLeCt");
    expect(preserve.ok && preserve.output).toContain("FrOm");
  });

  it("returns a structured error for genuinely malformed SQL", () => {
    const unterminated = formatSql("SELECT 'unterminated string FROM users;", {
      dialect: "postgresql",
      indent: "2",
      keywordCase: "upper",
    });

    expect(unterminated.ok).toBe(false);
    if (!unterminated.ok) {
      expect(unterminated.output).toBe("");
      expect(unterminated.error.message.length).toBeGreaterThan(0);
    }

    const unclosedParen = formatSql("SELECT * FROM [dbo].[Users] WHERE (a = 1", {
      dialect: "auto",
      indent: "2",
      keywordCase: "upper",
    });
    expect(unclosedParen.ok).toBe(false);
  });
});
