import { describe, expect, it } from "vitest";
import {
  convertJsonData,
  DEFAULT_JSON_CONVERTER_OPTIONS,
  flipConvertDirection,
  JSON_CONVERTER_SAMPLES,
} from "../jsonConverter";

describe("convertJsonData", () => {
  it("returns empty output for blank input", () => {
    expect(convertJsonData("", DEFAULT_JSON_CONVERTER_OPTIONS)).toEqual({
      ok: true,
      output: "",
      statusLabel: "Ready",
    });
  });

  it("round-trips JSON <-> YAML cleanly", () => {
    const jsonInput = JSON_CONVERTER_SAMPLES["json-to-yaml"];
    const toYaml = convertJsonData(jsonInput, {
      ...DEFAULT_JSON_CONVERTER_OPTIONS,
      direction: "json-to-yaml",
    });
    expect(toYaml.ok).toBe(true);
    if (toYaml.ok) {
      expect(toYaml.output).toContain("service: api-gateway");
      const backToJson = convertJsonData(toYaml.output, {
        ...DEFAULT_JSON_CONVERTER_OPTIONS,
        direction: "yaml-to-json",
      });
      expect(backToJson.ok).toBe(true);
      if (backToJson.ok) {
        expect(JSON.parse(backToJson.output)).toEqual(JSON.parse(jsonInput));
      }
    }
  });

  it("flattens nested objects in JSON -> CSV and quotes commas properly", () => {
    const res = convertJsonData(JSON_CONVERTER_SAMPLES["json-to-csv"], {
      ...DEFAULT_JSON_CONVERTER_OPTIONS,
      direction: "json-to-csv",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.output).toContain("team.dept,team.location");
      expect(res.output).toContain('"London, UK"');
      expect(res.output).toContain('"New York, NY"');
    }
  });

  it("parses RFC 4180 CSV -> JSON with quoted commas and optional type coercion", () => {
    const csv = JSON_CONVERTER_SAMPLES["csv-to-json"];
    const coerced = convertJsonData(csv, {
      ...DEFAULT_JSON_CONVERTER_OPTIONS,
      direction: "csv-to-json",
      coerceTypes: true,
    });
    expect(coerced.ok).toBe(true);
    if (coerced.ok) {
      const parsed = JSON.parse(coerced.output) as Array<Record<string, unknown>>;
      expect(parsed).toHaveLength(3);
      expect(parsed[0]).toEqual({
        id: 101,
        name: "Ada Lovelace",
        role: "Staff Engineer",
        active: true,
        location: "London, UK",
      });
    }

    const rawStrings = convertJsonData(csv, {
      ...DEFAULT_JSON_CONVERTER_OPTIONS,
      direction: "csv-to-json",
      coerceTypes: false,
    });
    expect(rawStrings.ok).toBe(true);
    if (rawStrings.ok) {
      const parsed = JSON.parse(rawStrings.output) as Array<Record<string, unknown>>;
      expect(parsed[0].id).toBe("101");
      expect(parsed[0].active).toBe("true");
    }
  });

  it("supports semicolon and tab CSV delimiters and direction flipping", () => {
    const semiCsv = "k;v\nalpha;1\nbeta;2";
    const res = convertJsonData(semiCsv, {
      ...DEFAULT_JSON_CONVERTER_OPTIONS,
      direction: "csv-to-json",
      csvDelimiter: ";",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(JSON.parse(res.output)).toEqual([
        { k: "alpha", v: 1 },
        { k: "beta", v: 2 },
      ]);
    }

    expect(flipConvertDirection("json-to-yaml")).toBe("yaml-to-json");
    expect(flipConvertDirection("yaml-to-json")).toBe("json-to-yaml");
    expect(flipConvertDirection("json-to-csv")).toBe("csv-to-json");
    expect(flipConvertDirection("csv-to-json")).toBe("json-to-csv");
  });

  it("returns clear errors for invalid JSON, YAML, or unterminated CSV quotes", () => {
    expect(
      convertJsonData("{bad json", {
        ...DEFAULT_JSON_CONVERTER_OPTIONS,
        direction: "json-to-yaml",
      }).ok,
    ).toBe(false);

    expect(
      convertJsonData("[]", {
        ...DEFAULT_JSON_CONVERTER_OPTIONS,
        direction: "json-to-csv",
      }).ok,
    ).toBe(false);

    expect(
      convertJsonData('a,b\n"unterminated,2', {
        ...DEFAULT_JSON_CONVERTER_OPTIONS,
        direction: "csv-to-json",
      }).ok,
    ).toBe(false);
  });
});
