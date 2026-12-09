import { describe, expect, it } from "vitest";
import {
  DEFAULT_SQL_OPTIONS,
  formatSql,
  SQL_DIALECTS,
  SQL_SAMPLE_INPUT,
} from "../sql";
import type { SqlDialect } from "../types";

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

  it("formats the sample query with default options", () => {
    const result = formatSql(SQL_SAMPLE_INPUT, DEFAULT_SQL_OPTIONS);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.output).toContain("WITH");
      expect(result.output).toContain("SELECT");
      expect(result.output).toContain("INNER JOIN");
      expect(result.output.split("\n").length).toBeGreaterThan(10);
    }
  });

  it("supports all 7 configured SQL dialects", () => {
    const dialectQueries: Record<SqlDialect, string> = {
      sql: "select id, name from users where active = 1;",
      postgresql: "select data->>'name' as name from events where id = $1;",
      mysql: "select `id`, `name` from `users` limit 10 offset 5;",
      tsql: "select top 10 [id], [name] from [dbo].[users];",
      sqlite: "select id, name from users where name glob 'a*';",
      bigquery: "select id, name from `project.dataset.users` limit 10;",
      plsql: "select id, name from users where rownum <= 10;",
    };

    expect(SQL_DIALECTS).toHaveLength(7);

    for (const { value: dialect } of SQL_DIALECTS) {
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

  it("returns a structured error for malformed SQL", () => {
    const result = formatSql("SELECT 'unterminated string FROM users;", {
      dialect: "postgresql",
      indent: "2",
      keywordCase: "upper",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.output).toBe("");
      expect(result.error.message.length).toBeGreaterThan(0);
    }
  });
});
