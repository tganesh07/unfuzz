import { describe, expect, it } from "vitest";
import {
  collapseSplitRows,
  collapseUnifiedRows,
  COMPARE_SAMPLES,
  computeCompareResult,
  DEFAULT_COMPARE_OPTIONS,
  detectContentFormat,
  detectPairedFormat,
} from "../compare";

describe("string & code compare engine", () => {
  it("auto-senses SQL, JSON, XML, and plain text accurately", () => {
    expect(
      detectContentFormat(
        "select a.id from [MyDb].[dbo].[Orders] a where a.total > 10",
      ),
    ).toBe("sql");
    expect(detectContentFormat('{"a":1,"b":[2,3]}')).toBe("json");
    expect(detectContentFormat("<root><item>hello</item></root>")).toBe("xml");
    expect(
      detectContentFormat("Release notes:\n- Fixed sticky header\n- Added diff"),
    ).toBe("text");
    expect(detectContentFormat("   ")).toBe("text");
  });

  it("uses paired format detection when one side is empty or plain text", () => {
    expect(detectPairedFormat('{"x":1}', "")).toBe("json");
    expect(detectPairedFormat("", "<root><a/></root>")).toBe("xml");
    expect(
      detectPairedFormat("SELECT id FROM users", "SELECT id, name FROM users"),
    ).toBe("sql");
  });

  it("auto-formats unformatted SQL (including SQL Server brackets) before comparing", () => {
    const left =
      "select o.id, o.total from [SalesDB].[dbo].[Orders] o where o.status = 'paid';";
    const right = `
      SELECT
        o.id,
        o.total
      FROM
        [SalesDB].[dbo].[Orders] o
      WHERE
        o.status = 'paid';
    `;

    // Semantically identical SQL with totally different formatting -> 0 diffs!
    const identicalRes = computeCompareResult(left, right, {
      ...DEFAULT_COMPARE_OPTIONS,
      autoFormat: true,
    });
    expect(identicalRes.detectedFormat).toBe("sql");
    expect(identicalRes.leftWasFormatted).toBe(true);
    expect(identicalRes.rightWasFormatted).toBe(true);
    expect(identicalRes.stats.identical).toBe(true);
    expect(identicalRes.stats.hunks).toBe(0);

    // Turning auto-format off exposes the raw formatting differences
    const rawRes = computeCompareResult(left, right, {
      ...DEFAULT_COMPARE_OPTIONS,
      autoFormat: false,
    });
    expect(rawRes.stats.identical).toBe(false);
  });

  it("auto-formats unformatted JSON and ignores reordered keys when sortJsonKeys is enabled", () => {
    const left = '{"b":2,"a":{"y":10,"x":20}}';
    const right = '{\n  "a": {\n    "x": 20,\n    "y": 10\n  },\n  "b": 2\n}';

    const sortedRes = computeCompareResult(left, right, {
      ...DEFAULT_COMPARE_OPTIONS,
      sortJsonKeys: true,
    });
    expect(sortedRes.detectedFormat).toBe("json");
    expect(sortedRes.stats.identical).toBe(true);

    const unsortedRes = computeCompareResult(left, right, {
      ...DEFAULT_COMPARE_OPTIONS,
      sortJsonKeys: false,
    });
    expect(unsortedRes.stats.identical).toBe(false);
  });

  it("auto-formats minified vs pretty XML and highlights only real changes", () => {
    const xmlSample = COMPARE_SAMPLES.find((s) => s.id === "xml")!;
    const res = computeCompareResult(
      xmlSample.left,
      xmlSample.right,
      DEFAULT_COMPARE_OPTIONS,
    );

    expect(res.detectedFormat).toBe("xml");
    expect(res.leftWasFormatted).toBe(true);
    expect(res.rightWasFormatted).toBe(true);
    expect(res.stats.identical).toBe(false);
    expect(res.stats.modifications).toBeGreaterThan(0);
    expect(res.stats.additions).toBeGreaterThan(0);
    expect(res.unifiedPatch).toContain("staging");
    expect(res.unifiedPatch).toContain("production");

    const modifiedRow = res.splitRows.find((r) => r.kind === "modify");
    expect(modifiedRow?.leftSegments?.some((s) => s.changed)).toBe(true);
    expect(modifiedRow?.rightSegments?.some((s) => s.changed)).toBe(true);
  });

  it("handles very long SQL queries efficiently and collapses unchanged context cleanly", () => {
    const columns = Array.from(
      { length: 120 },
      (_, idx) => `t.col_${idx + 1} as alias_${idx + 1}`,
    );
    const leftSql = `select ${columns.join(", ")} from [Analytics].[dbo].[FactMetrics] t where t.region = 'us-east';`;

    const modifiedCols = [...columns];
    modifiedCols[59] = "t.col_60_v2 as alias_60";
    const rightSql = `select ${modifiedCols.join(", ")} from [Analytics].[dbo].[FactMetrics] t where t.region = 'us-west';`;

    const res = computeCompareResult(
      leftSql,
      rightSql,
      DEFAULT_COMPARE_OPTIONS,
    );
    expect(res.detectedFormat).toBe("sql");
    expect(res.splitRows.length).toBeGreaterThan(120);
    expect(res.stats.hunks).toBe(2);
    expect(res.stats.modifications).toBe(2);

    const collapsedSplit = collapseSplitRows(res.splitRows, 2);
    const collapsedBlocks = collapsedSplit.filter(
      (item) => item.type === "collapsed",
    );
    expect(collapsedBlocks.length).toBeGreaterThanOrEqual(2);

    const collapsedUnified = collapseUnifiedRows(res.unifiedRows, 2);
    expect(
      collapsedUnified.some((item) => item.type === "collapsed"),
    ).toBe(true);
  });

  it("supports ignoreCase and ignoreWhitespace options", () => {
    const resCase = computeCompareResult("Hello World", "hello world", {
      ...DEFAULT_COMPARE_OPTIONS,
      ignoreCase: true,
    });
    expect(resCase.stats.identical).toBe(true);

    const resWs = computeCompareResult("a   b\nc", "a b\nc", {
      ...DEFAULT_COMPARE_OPTIONS,
      ignoreWhitespace: true,
    });
    expect(resWs.stats.identical).toBe(true);
  });

  it("gracefully falls back to raw comparison when one side has invalid syntax", () => {
    const validJson = '{"ok": true, "count": 1}';
    const brokenJson = '{"ok": true, "count": }';

    const res = computeCompareResult(
      validJson,
      brokenJson,
      DEFAULT_COMPARE_OPTIONS,
    );
    expect(res.effectiveFormat).toBe("json");
    expect(res.leftWasFormatted).toBe(true);
    expect(res.rightWasFormatted).toBe(false);
    expect(res.rightFormatNote).toMatch(/Could not auto-format as JSON/i);
    expect(res.stats.identical).toBe(false);
  });
});
