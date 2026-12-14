import { describe, expect, it } from "vitest";
import {
  applyCaseTransform,
  DEFAULT_TEXT_TOOLS_OPTIONS,
  TEXT_TOOLS_SAMPLE_INPUT,
  transformTextList,
} from "../textTools";

describe("text cleaner & SQL IN builder", () => {
  it("trims, removes empty lines, deduplicates, natural-sorts, and builds SQL IN clause", () => {
    const res = transformTextList(
      TEXT_TOOLS_SAMPLE_INPUT,
      DEFAULT_TEXT_TOOLS_OPTIONS,
    );
    expect(res.stats).toEqual({
      inputCount: 8,
      outputCount: 5,
      removedEmpty: 1,
      removedDuplicates: 2,
    });
    expect(res.items).toEqual([
      "ord_10003",
      "ord_10008",
      "ord_10019",
      "ord_10042",
      "ord_10099",
    ]);
    expect(res.output).toBe(
      "IN ('ord_10003', 'ord_10008', 'ord_10019', 'ord_10042', 'ord_10099')",
    );
  });

  it("escapes single quotes in SQL IN strings and handles numeric SQL IN", () => {
    const strSql = transformTextList("O'Reilly\nD'Angelo", {
      ...DEFAULT_TEXT_TOOLS_OPTIONS,
      sortMode: "none",
      outputFormat: "sql-in-string",
    });
    expect(strSql.output).toBe("IN ('O''Reilly', 'D''Angelo')");

    const numSql = transformTextList("101, 205, 101, 42", {
      ...DEFAULT_TEXT_TOOLS_OPTIONS,
      splitMode: "smart",
      sortMode: "natural",
      outputFormat: "sql-in-number",
    });
    expect(numSql.output).toBe("IN (42, 101, 205)");
  });

  it("supports JSON array, CSV, case-insensitive deduplication, and case converters", () => {
    const jsonRes = transformTextList("Alpha\nalpha\nBeta", {
      ...DEFAULT_TEXT_TOOLS_OPTIONS,
      caseSensitiveDedupe: false,
      sortMode: "none",
      outputFormat: "json-array",
    });
    expect(jsonRes.items).toEqual(["Alpha", "Beta"]);
    expect(JSON.parse(jsonRes.output)).toEqual(["Alpha", "Beta"]);

    expect(applyCaseTransform("order_item_id", "camel")).toBe("orderItemId");
    expect(applyCaseTransform("orderItemId", "snake")).toBe("order_item_id");
    expect(applyCaseTransform("orderItemId", "kebab")).toBe("order-item-id");
    expect(applyCaseTransform("order_item_id", "pascal")).toBe("OrderItemId");
    expect(applyCaseTransform("hello world", "title")).toBe("Hello World");
  });
});
