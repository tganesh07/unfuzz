import { describe, expect, it } from "vitest";
import {
  DEFAULT_JSON_OPTIONS,
  formatJson,
  JSON_SAMPLE_INPUT,
  sortJsonKeysDeep,
} from "../json";

describe("formatJson", () => {
  it("returns empty output for blank input", () => {
    expect(formatJson("")).toEqual({
      ok: true,
      output: "",
      statusLabel: "Ready",
    });
    expect(formatJson("   \n  ")).toEqual({
      ok: true,
      output: "",
      statusLabel: "Ready",
    });
  });

  it("prettifies JSON with 2-space, 4-space, and tab indentation", () => {
    const input = '{"b":1,"a":{"d":2,"c":3}}';

    const two = formatJson(input, {
      mode: "prettify",
      indent: "2",
      sortKeys: false,
    });
    const four = formatJson(input, {
      mode: "prettify",
      indent: "4",
      sortKeys: false,
    });
    const tab = formatJson(input, {
      mode: "prettify",
      indent: "tab",
      sortKeys: false,
    });

    expect(two.ok && two.output).toContain('\n  "b": 1,');
    expect(four.ok && four.output).toContain('\n    "b": 1,');
    expect(tab.ok && tab.output).toContain('\n\t"b": 1,');
  });

  it("minifies JSON cleanly", () => {
    const result = formatJson(
      `{\n  "name": "Byte Beauty",\n  "flags": [true, false, null]\n}`,
      {
        mode: "minify",
        indent: "4",
        sortKeys: false,
      },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.output).toBe('{"name":"Byte Beauty","flags":[true,false,null]}');
    }
  });

  it("recursively sorts object keys while preserving array element order", () => {
    const input =
      '{"z":1,"a":{"d":4,"b":2},"list":[{"y":2,"x":1},{"b":3,"a":4}]}';

    const result = formatJson(input, {
      mode: "minify",
      indent: "2",
      sortKeys: true,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.output).toBe(
        '{"a":{"b":2,"d":4},"list":[{"x":1,"y":2},{"a":4,"b":3}],"z":1}',
      );
    }

    expect(sortJsonKeysDeep([3, 1, 2])).toEqual([3, 1, 2]);
  });

  it("handles JSON primitives and sample payload", () => {
    expect(formatJson("true", DEFAULT_JSON_OPTIONS)).toMatchObject({
      ok: true,
      output: "true",
    });
    expect(formatJson("null", DEFAULT_JSON_OPTIONS)).toMatchObject({
      ok: true,
      output: "null",
    });
    expect(formatJson("42", DEFAULT_JSON_OPTIONS)).toMatchObject({
      ok: true,
      output: "42",
    });

    const sample = formatJson(JSON_SAMPLE_INPUT, DEFAULT_JSON_OPTIONS);
    expect(sample.ok).toBe(true);
  });

  it("reports syntax errors with line and column details when available", () => {
    const badJson = '{\n  "ok": true,\n  "broken": [1, 2,]\n}';
    const result = formatJson(badJson, DEFAULT_JSON_OPTIONS);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.output).toBe("");
      expect(result.error.message.length).toBeGreaterThan(0);
      expect(result.error.line).toBe(3);
    }
  });
});
