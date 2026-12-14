import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import type {
  CsvDelimiter,
  FormatResult,
  JsonConvertDirection,
  JsonConverterOptions,
} from "./types";

export const JSON_CONVERT_DIRECTIONS: ReadonlyArray<{
  value: JsonConvertDirection;
  label: string;
}> = [
  { value: "json-to-yaml", label: "JSON → YAML" },
  { value: "yaml-to-json", label: "YAML → JSON" },
  { value: "json-to-csv", label: "JSON → CSV" },
  { value: "csv-to-json", label: "CSV → JSON" },
];

export const DEFAULT_JSON_CONVERTER_OPTIONS: JsonConverterOptions = {
  direction: "json-to-yaml",
  indent: "2",
  csvDelimiter: ",",
  coerceTypes: true,
};

export const JSON_CONVERTER_SAMPLES: Record<JsonConvertDirection, string> = {
  "json-to-yaml": `[
  {
    "id": 101,
    "service": "api-gateway",
    "region": "us-east",
    "replicas": 3,
    "tls": { "enabled": true, "minVersion": "1.3" }
  },
  {
    "id": 102,
    "service": "billing-worker",
    "region": "eu-west",
    "replicas": 2,
    "tls": { "enabled": true, "minVersion": "1.3" }
  }
]`,
  "yaml-to-json": `service: unfuzz-edge
version: 2
deployment:
  region: global
  caching: true
  routes:
    - /sql-formatter/
    - /json-converter/
    - /jwt-decoder/
limits:
  maxPayloadKb: 500`,
  "json-to-csv": `[
  {
    "id": 101,
    "name": "Ada Lovelace",
    "role": "Staff Engineer",
    "active": true,
    "team": { "dept": "Platform", "location": "London, UK" }
  },
  {
    "id": 102,
    "name": "Grace Hopper",
    "role": "Principal Architect",
    "active": true,
    "team": { "dept": "Compilers", "location": "New York, NY" }
  }
]`,
  "csv-to-json": `id,name,role,active,location
101,Ada Lovelace,Staff Engineer,true,"London, UK"
102,Grace Hopper,Principal Architect,true,"New York, NY"
103,Alan Turing,Research Lead,false,"Manchester, UK"`,
};

export const JSON_CONVERTER_SAMPLE_INPUT =
  JSON_CONVERTER_SAMPLES["json-to-yaml"];

export function flipConvertDirection(
  dir: JsonConvertDirection,
): JsonConvertDirection {
  switch (dir) {
    case "json-to-yaml":
      return "yaml-to-json";
    case "yaml-to-json":
      return "json-to-yaml";
    case "json-to-csv":
      return "csv-to-json";
    case "csv-to-json":
      return "json-to-csv";
  }
}

function flattenRecord(
  value: Record<string, unknown>,
  prefix = "",
  target: Record<string, unknown> = {},
): Record<string, unknown> {
  for (const [key, val] of Object.entries(value)) {
    const nextKey = prefix ? `${prefix}.${key}` : key;
    if (
      val !== null &&
      typeof val === "object" &&
      !Array.isArray(val) &&
      Object.keys(val as Record<string, unknown>).length > 0
    ) {
      flattenRecord(val as Record<string, unknown>, nextKey, target);
    } else {
      target[nextKey] = val;
    }
  }
  return target;
}

function escapeCsvCell(value: unknown, delimiter: CsvDelimiter): string {
  if (value === null || value === undefined) {
    return "";
  }
  const str =
    typeof value === "object" ? JSON.stringify(value) : String(value);
  const needsQuotes =
    str.includes(delimiter) ||
    str.includes('"') ||
    str.includes("\n") ||
    str.includes("\r");
  if (!needsQuotes) {
    return str;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function jsonToCsv(data: unknown, delimiter: CsvDelimiter): string {
  const rowsRaw = Array.isArray(data)
    ? data
    : data !== null && typeof data === "object"
      ? [data]
      : null;

  if (!rowsRaw || rowsRaw.length === 0) {
    throw new Error(
      "JSON → CSV requires a non-empty JSON object or array of objects.",
    );
  }

  const flattened: Array<Record<string, unknown>> = rowsRaw.map((item) => {
    if (item !== null && typeof item === "object" && !Array.isArray(item)) {
      return flattenRecord(item as Record<string, unknown>);
    }
    return { value: item };
  });

  const headers: string[] = [];
  const seen = new Set<string>();
  for (const row of flattened) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key);
        headers.push(key);
      }
    }
  }

  const lines: string[] = [
    headers.map((h) => escapeCsvCell(h, delimiter)).join(delimiter),
  ];

  for (const row of flattened) {
    lines.push(
      headers.map((h) => escapeCsvCell(row[h], delimiter)).join(delimiter),
    );
  }

  return lines.join("\n");
}

function parseCsvRows(input: string, delimiter: CsvDelimiter): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (inQuotes) {
    throw new Error("Unterminated quoted field in CSV input.");
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter(
    (r) => !(r.length === 1 && r[0].trim().length === 0),
  );
}

function coerceCsvScalar(raw: string): unknown {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return "";
  }
  if (trimmed === "true") {
    return true;
  }
  if (trimmed === "false") {
    return false;
  }
  if (trimmed === "null") {
    return null;
  }
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (Number.isFinite(num)) {
      return num;
    }
  }
  return raw;
}

function csvToJson(
  input: string,
  delimiter: CsvDelimiter,
  coerceTypes: boolean,
  indentSpaces: number,
): string {
  const rows = parseCsvRows(input, delimiter);
  if (rows.length === 0) {
    return "[]";
  }

  const headers = rows[0].map((h, idx) => h.trim() || `column_${idx + 1}`);
  const records = rows.slice(1).map((cells) => {
    const obj: Record<string, unknown> = {};
    for (let i = 0; i < headers.length; i += 1) {
      const rawVal = cells[i] ?? "";
      obj[headers[i]] = coerceTypes ? coerceCsvScalar(rawVal) : rawVal;
    }
    return obj;
  });

  return JSON.stringify(records, null, indentSpaces);
}

export function convertJsonData(
  input: string,
  options: JsonConverterOptions = DEFAULT_JSON_CONVERTER_OPTIONS,
): FormatResult {
  if (input.trim().length === 0) {
    return { ok: true, output: "", statusLabel: "Ready" };
  }

  const indentSpaces = options.indent === "4" ? 4 : 2;

  try {
    switch (options.direction) {
      case "json-to-yaml": {
        const parsed: unknown = JSON.parse(input);
        const yamlOut = stringifyYaml(parsed, { indent: indentSpaces }).trimEnd();
        return {
          ok: true,
          output: yamlOut,
          statusLabel: "Converted · JSON → YAML",
        };
      }
      case "yaml-to-json": {
        const parsed: unknown = parseYaml(input);
        const jsonOut = JSON.stringify(parsed, null, indentSpaces);
        return {
          ok: true,
          output: jsonOut,
          statusLabel: "Converted · YAML → JSON",
        };
      }
      case "json-to-csv": {
        const parsed: unknown = JSON.parse(input);
        const csvOut = jsonToCsv(parsed, options.csvDelimiter);
        return {
          ok: true,
          output: csvOut,
          statusLabel: "Converted · JSON → CSV",
        };
      }
      case "csv-to-json": {
        const jsonOut = csvToJson(
          input,
          options.csvDelimiter,
          options.coerceTypes,
          indentSpaces,
        );
        return {
          ok: true,
          output: jsonOut,
          statusLabel: "Converted · CSV → JSON",
        };
      }
    }
  } catch (err) {
    return {
      ok: false,
      output: "",
      error: {
        message:
          err instanceof Error ? err.message : "Conversion failed.",
      },
    };
  }
}
