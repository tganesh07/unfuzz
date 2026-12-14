export type ToolSlug =
  | "sql-formatter"
  | "json-formatter"
  | "xml-formatter"
  | "url-encoder"
  | "string-compare"
  | "jwt-decoder"
  | "base64"
  | "json-converter"
  | "regex-tester"
  | "hash-generator"
  | "timestamp"
  | "cron-parser"
  | "text-tools"
  | "generators";

export type EditorLanguage = "sql" | "json" | "xml" | "plain";

export type IndentOption = "2" | "4" | "tab";

export type ExplicitSqlDialect =
  | "sql"
  | "postgresql"
  | "mysql"
  | "tsql"
  | "sqlite"
  | "bigquery"
  | "plsql";

export type SqlDialect = "auto" | ExplicitSqlDialect;

export type SqlKeywordCase = "upper" | "lower" | "preserve";

export interface SqlFormatterOptions {
  dialect: SqlDialect;
  indent: IndentOption;
  keywordCase: SqlKeywordCase;
}

export type JsonMode = "prettify" | "minify";

export interface JsonFormatterOptions {
  mode: JsonMode;
  indent: IndentOption;
  sortKeys: boolean;
}

export type XmlMode = "prettify" | "minify";

export interface XmlFormatterOptions {
  mode: XmlMode;
  indent: IndentOption;
  inlineText: boolean;
}

export type UrlMode = "encode" | "decode";
export type UrlScope = "component" | "full";

export interface UrlEncoderOptions {
  mode: UrlMode;
  scope: UrlScope;
  spaceAsPlus: boolean;
}

export type CompareFormatMode = "auto" | "sql" | "json" | "xml" | "text";
export type DetectedCompareFormat = "sql" | "json" | "xml" | "text";
export type CompareViewMode = "split" | "unified";

export interface CompareOptions {
  formatMode: CompareFormatMode;
  autoFormat: boolean;
  ignoreWhitespace: boolean;
  ignoreCase: boolean;
  sortJsonKeys: boolean;
  changesOnly: boolean;
  viewMode: CompareViewMode;
}

export interface JwtDecoderOptions {
  sortKeys: boolean;
}

export type Base64Mode = "encode" | "decode";
export type Base64Variant = "standard" | "url";

export interface Base64Options {
  mode: Base64Mode;
  variant: Base64Variant;
  noPadding: boolean;
  lineWrap: boolean;
}

export type JsonConvertDirection =
  | "json-to-yaml"
  | "yaml-to-json"
  | "json-to-csv"
  | "csv-to-json";

export type CsvDelimiter = "," | ";" | "\t";

export interface JsonConverterOptions {
  direction: JsonConvertDirection;
  indent: "2" | "4";
  csvDelimiter: CsvDelimiter;
  coerceTypes: boolean;
}

export interface RegexTesterOptions {
  pattern: string;
  flags: string;
  replacement: string;
}

export type HashOutputEncoding = "hex" | "HEX" | "base64";

export interface HashGeneratorOptions {
  encoding: HashOutputEncoding;
  hmacSecret: string;
}

export type TimestampUnitMode = "auto" | "s" | "ms" | "us" | "ns";

export interface TimestampOptions {
  unitMode: TimestampUnitMode;
  assumeUtcForNaive: boolean;
}

export type CronTimezoneMode = "utc" | "local";

export interface CronParserOptions {
  timezone: CronTimezoneMode;
  runCount: number;
}

export type TextSplitMode = "newline" | "smart";
export type TextSortMode = "none" | "natural" | "asc" | "desc" | "length";
export type TextCaseMode =
  | "keep"
  | "lower"
  | "upper"
  | "title"
  | "camel"
  | "pascal"
  | "snake"
  | "kebab";
export type TextOutputFormat =
  | "lines"
  | "sql-in-string"
  | "sql-in-number"
  | "quoted-lines"
  | "json-array"
  | "csv";

export interface TextToolsOptions {
  splitMode: TextSplitMode;
  trim: boolean;
  removeEmpty: boolean;
  deduplicate: boolean;
  caseSensitiveDedupe: boolean;
  sortMode: TextSortMode;
  caseMode: TextCaseMode;
  outputFormat: TextOutputFormat;
}

export type GeneratorMode =
  | "uuid-v7"
  | "uuid-v4"
  | "api-key"
  | "hex-secret"
  | "password";

export interface GeneratorsOptions {
  mode: GeneratorMode;
  count: number;
  uppercase: boolean;
  hyphens: boolean;
  secretBytes: number;
  apiKeyPrefix: string;
  passwordLength: number;
  includeUpper: boolean;
  includeLower: boolean;
  includeDigits: boolean;
  includeSymbols: boolean;
  excludeAmbiguous: boolean;
}

export type ToolOptionsMap = {
  "sql-formatter": SqlFormatterOptions;
  "json-formatter": JsonFormatterOptions;
  "xml-formatter": XmlFormatterOptions;
  "url-encoder": UrlEncoderOptions;
  "string-compare": CompareOptions;
  "jwt-decoder": JwtDecoderOptions;
  base64: Base64Options;
  "json-converter": JsonConverterOptions;
  "regex-tester": RegexTesterOptions;
  "hash-generator": HashGeneratorOptions;
  timestamp: TimestampOptions;
  "cron-parser": CronParserOptions;
  "text-tools": TextToolsOptions;
  generators: GeneratorsOptions;
};

export interface FormatError {
  message: string;
  line?: number;
  column?: number;
}

export type FormatResult =
  | {
      ok: true;
      output: string;
      statusLabel?: string;
    }
  | {
      ok: false;
      output: string;
      error: FormatError;
    };

export interface TextMetrics {
  lines: number;
  chars: number;
  bytes: number;
}

export interface ToolDefinition<S extends ToolSlug = ToolSlug> {
  slug: S;
  name: string;
  shortName: string;
  badge: string;
  tagline: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  keywords: readonly string[];
  language: EditorLanguage;
  inputLabel: string;
  outputLabel: string;
  inputPlaceholder: string;
  sampleInput: string;
  defaultOptions: ToolOptionsMap[S];
  features: readonly string[];
  run: (input: string, options: ToolOptionsMap[S]) => FormatResult;
}

export type AnyToolDefinition = {
  [K in ToolSlug]: ToolDefinition<K>;
}[ToolSlug];

