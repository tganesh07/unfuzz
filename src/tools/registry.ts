import {
  BASE64_SAMPLE_INPUT,
  DEFAULT_BASE64_OPTIONS,
  transformBase64,
} from "./base64";
import {
  DEFAULT_COMPARE_OPTIONS,
  DEFAULT_COMPARE_SAMPLE,
  runComparePreview,
} from "./compare";
import {
  CRON_SAMPLE_INPUT,
  DEFAULT_CRON_OPTIONS,
  runCronPreview,
} from "./cron";
import {
  DEFAULT_GENERATORS_OPTIONS,
  GENERATORS_SAMPLE_INPUT,
  runGeneratorsPreview,
} from "./generators";
import {
  DEFAULT_HASH_OPTIONS,
  HASH_SAMPLE_INPUT,
  runHashPreview,
} from "./hash";
import { DEFAULT_JSON_OPTIONS, formatJson, JSON_SAMPLE_INPUT } from "./json";
import {
  convertJsonData,
  DEFAULT_JSON_CONVERTER_OPTIONS,
  JSON_CONVERTER_SAMPLE_INPUT,
} from "./jsonConverter";
import { DEFAULT_JWT_OPTIONS, JWT_SAMPLE_INPUT, runJwtPreview } from "./jwt";
import {
  DEFAULT_REGEX_OPTIONS,
  REGEX_SAMPLE_INPUT,
  runRegexPreview,
} from "./regex";
import { DEFAULT_SQL_OPTIONS, formatSql, SQL_SAMPLE_INPUT } from "./sql";
import {
  DEFAULT_TEXT_TOOLS_OPTIONS,
  runTextToolsPreview,
  TEXT_TOOLS_SAMPLE_INPUT,
} from "./textTools";
import {
  DEFAULT_TIMESTAMP_OPTIONS,
  runTimestampPreview,
  TIMESTAMP_SAMPLE_INPUT,
} from "./timestamp";
import type { AnyToolDefinition, ToolDefinition, ToolSlug } from "./types";
import { DEFAULT_URL_OPTIONS, transformUrl, URL_SAMPLE_INPUT } from "./url";
import { DEFAULT_XML_OPTIONS, formatXml, XML_SAMPLE_INPUT } from "./xml";

export const TOOL_REGISTRY: { [K in ToolSlug]: ToolDefinition<K> } = {
  "sql-formatter": {
    slug: "sql-formatter",
    name: "SQL Formatter",
    shortName: "SQL",
    badge: "7 Dialects",
    tagline: "Beautify queries across Standard SQL, PostgreSQL, MySQL, BigQuery, and more.",
    description:
      "Format complex SQL queries locally with dialect awareness, customizable indentation, and keyword casing.",
    seoTitle: "SQL Formatter — Online SQL Beautifier (100% Client-Side)",
    seoDescription:
      "Format and beautify Standard SQL, PostgreSQL, MySQL, T-SQL, SQLite, BigQuery, and PL/SQL queries directly in your browser with zero server calls.",
    keywords: [
      "sql formatter",
      "sql beautifier",
      "postgresql formatter",
      "mysql formatter",
      "bigquery sql formatter",
      "client-side sql formatter",
    ],
    language: "sql",
    inputLabel: "SQL Input",
    outputLabel: "Formatted SQL",
    inputPlaceholder: "Paste a SQL query to format locally...",
    sampleInput: SQL_SAMPLE_INPUT,
    defaultOptions: DEFAULT_SQL_OPTIONS,
    features: [
      "Standard SQL, PostgreSQL, MySQL, T-SQL, SQLite, BigQuery & PL/SQL",
      "2-space, 4-space, or Tab indentation",
      "UPPER, lower, or Keep keyword casing",
    ],
    run: formatSql,
  },
  "json-formatter": {
    slug: "json-formatter",
    name: "JSON Formatter & Validator",
    shortName: "JSON",
    badge: "Validate & Sort",
    tagline: "Prettify, minify, recursively sort keys, and pinpoint syntax errors inline.",
    description:
      "Validate and format JSON payloads instantly with recursive key sorting, indentation control, and line/column error reporting.",
    seoTitle: "JSON Formatter & Validator — Prettify, Minify & Sort Keys",
    seoDescription:
      "Validate, prettify, minify, and recursively sort JSON keys 100% locally in your browser with line-and-column syntax diagnostics.",
    keywords: [
      "json formatter",
      "json validator",
      "json prettifier",
      "json minifier",
      "sort json keys",
      "privacy-first json tool",
    ],
    language: "json",
    inputLabel: "JSON Input",
    outputLabel: "Formatted JSON",
    inputPlaceholder: "Paste JSON payload to validate and format locally...",
    sampleInput: JSON_SAMPLE_INPUT,
    defaultOptions: DEFAULT_JSON_OPTIONS,
    features: [
      "Instant Prettify & Minify modes",
      "Recursive alphabetical key sorting",
      "Inline syntax error banner with line & column",
    ],
    run: formatJson,
  },
  "xml-formatter": {
    slug: "xml-formatter",
    name: "XML Formatter & Validator",
    shortName: "XML",
    badge: "Strict DOM Check",
    tagline: "Format and strictly validate XML documents while preserving CDATA and comments.",
    description:
      "Prettify or minify XML with strict browser DOMParser validation, configurable indentation, and inline text node control.",
    seoTitle: "XML Formatter & Validator — Strict In-Browser XML Beautifier",
    seoDescription:
      "Format, minify, and strictly validate XML documents in your browser using DOMParser and xml-formatter with zero backend uploads.",
    keywords: [
      "xml formatter",
      "xml validator",
      "xml beautifier",
      "xml minifier",
      "strict xml parser",
      "client-side xml formatter",
    ],
    language: "xml",
    inputLabel: "XML Input",
    outputLabel: "Formatted XML",
    inputPlaceholder: "Paste XML document to validate and format locally...",
    sampleInput: XML_SAMPLE_INPUT,
    defaultOptions: DEFAULT_XML_OPTIONS,
    features: [
      "Strict DOMParser + XML parser validation",
      "Prettify or Minify with inline text control",
      "Preserves declarations, comments & CDATA",
    ],
    run: formatXml,
  },
  "url-encoder": {
    slug: "url-encoder",
    name: "URL Encode / Decode",
    shortName: "URL",
    badge: "Component & URI",
    tagline: "Percent-encode or decode URI components and full URLs with one-click swap.",
    description:
      "Safely encode and decode query parameters or complete URLs with optional form-style '+' space handling and instant round-trip swap.",
    seoTitle: "URL Encoder & Decoder — Component & Full URI Percent Encoding",
    seoDescription:
      "Encode and decode URL components or full URIs locally in your browser with Space-as-'+' support and one-click round-trip swap.",
    keywords: [
      "url encoder",
      "url decoder",
      "encodeURIComponent",
      "encodeURI",
      "percent encoding",
      "query string encoder",
    ],
    language: "plain",
    inputLabel: "Source Text / URL",
    outputLabel: "Result",
    inputPlaceholder: "Paste a URL, query parameter, or encoded string...",
    sampleInput: URL_SAMPLE_INPUT,
    defaultOptions: DEFAULT_URL_OPTIONS,
    features: [
      "Component (encodeURIComponent) vs Full URI (encodeURI)",
      "Optional Space as '+' form-encoding mode",
      "One-click Swap to round-trip output back to input",
    ],
    run: transformUrl,
  },
  "string-compare": {
    slug: "string-compare",
    name: "String & Code Compare",
    shortName: "Compare",
    badge: "Auto-Format Diff",
    tagline:
      "Compare long SQL queries, JSON, XML, or plain text with auto-formatting and inline highlights.",
    description:
      "Auto-sense SQL, JSON, or XML, format unformatted payloads automatically, and inspect side-by-side or unified diffs with inline change highlights.",
    seoTitle:
      "String & Code Compare — Auto-Format Diff for SQL, JSON & XML",
    seoDescription:
      "Compare long SQL queries, JSON payloads, XML documents, and plain text 100% locally in your browser with automatic formatting and inline diff highlighting.",
    keywords: [
      "string compare",
      "diff checker",
      "sql diff",
      "json diff",
      "xml diff",
      "auto format diff",
      "client-side diff tool",
    ],
    language: "plain",
    inputLabel: "Original (Left)",
    outputLabel: "Modified (Right)",
    inputPlaceholder:
      "Paste original SQL, JSON, XML, or plain text to compare...",
    sampleInput: DEFAULT_COMPARE_SAMPLE.left,
    defaultOptions: DEFAULT_COMPARE_OPTIONS,
    features: [
      "Auto-senses & formats unformatted SQL, JSON & XML before diffing",
      "Side-by-side & Unified views with inline word/token highlights",
      "Changes-only folding & Prev/Next jump navigation for long payloads",
    ],
    run: runComparePreview,
  },
  "jwt-decoder": {
    slug: "jwt-decoder",
    name: "JWT Decoder & Inspector",
    shortName: "JWT",
    badge: "Header & Claims",
    tagline:
      "Decode JWT headers and claims locally with live expiry checks and timestamp conversion.",
    description:
      "Inspect JSON Web Tokens (JWT) and Bearer headers 100% locally in your browser with Base64URL decoding, claim timestamps, and expiration checks.",
    seoTitle: "JWT Decoder & Inspector — 100% Client-Side JSON Web Token Viewer",
    seoDescription:
      "Decode and inspect JWT headers, payload claims, and exp/iat/nbf timestamps strictly in your browser with zero server calls or token storage.",
    keywords: [
      "jwt decoder",
      "jwt inspector",
      "json web token decoder",
      "bearer token decoder",
      "offline jwt decoder",
      "client-side jwt tool",
    ],
    language: "json",
    inputLabel: "Encoded JWT",
    outputLabel: "Decoded Payload",
    inputPlaceholder: "Paste a JWT or Authorization: Bearer token...",
    sampleInput: JWT_SAMPLE_INPUT,
    defaultOptions: DEFAULT_JWT_OPTIONS,
    features: [
      "Auto-strips Authorization: Bearer prefix and whitespace",
      "Syntax-highlighted Header & Payload JSON with optional key sorting",
      "Live Valid / Expired badge with local & UTC claim timestamps",
    ],
    run: runJwtPreview,
  },
  base64: {
    slug: "base64",
    name: "Base64 Encode / Decode",
    shortName: "Base64",
    badge: "Std & URL-Safe",
    tagline:
      "Encode and decode UTF-8 text in Standard or URL-safe Base64 with one-click swap.",
    description:
      "UTF-8 safe Base64 encoding and decoding for Kubernetes Secrets, Basic Auth headers, and API payloads—100% locally in your browser.",
    seoTitle: "Base64 Encoder & Decoder — UTF-8 & URL-Safe Base64 Tool",
    seoDescription:
      "Encode and decode Standard or URL-safe Base64 strings with UTF-8 safety, optional padding removal, and 76-char MIME wrapping 100% locally.",
    keywords: [
      "base64 encoder",
      "base64 decoder",
      "base64url",
      "utf-8 base64",
      "kubernetes secret base64",
      "client-side base64 tool",
    ],
    language: "plain",
    inputLabel: "Source Text / Base64",
    outputLabel: "Result",
    inputPlaceholder: "Paste plain text or Base64 string to encode/decode...",
    sampleInput: BASE64_SAMPLE_INPUT,
    defaultOptions: DEFAULT_BASE64_OPTIONS,
    features: [
      "Standard (+/) and URL-safe (-_) Base64 variants",
      "Full UTF-8 support, optional no-padding & 76-char line wrap",
      "One-click Swap to immediately round-trip Encode ↔ Decode",
    ],
    run: transformBase64,
  },
  "json-converter": {
    slug: "json-converter",
    name: "JSON ↔ YAML / CSV Converter",
    shortName: "Convert",
    badge: "JSON · YAML · CSV",
    tagline:
      "Convert seamlessly between JSON, YAML, and RFC 4180 CSV with nested object flattening.",
    description:
      "Transform JSON to YAML or CSV and parse YAML or CSV back to structured JSON locally in your browser with automatic quoting and type coercion.",
    seoTitle: "JSON to YAML & CSV Converter — Bidirectional Client-Side Tool",
    seoDescription:
      "Convert JSON to YAML, YAML to JSON, JSON to CSV, and CSV to JSON 100% locally in your browser with dot-notation flattening and RFC 4180 quoting.",
    keywords: [
      "json to yaml",
      "yaml to json",
      "json to csv",
      "csv to json",
      "kubernetes yaml converter",
      "client-side data converter",
    ],
    language: "json",
    inputLabel: "Source Data",
    outputLabel: "Converted Output",
    inputPlaceholder: "Paste JSON, YAML, or CSV to convert locally...",
    sampleInput: JSON_CONVERTER_SAMPLE_INPUT,
    defaultOptions: DEFAULT_JSON_CONVERTER_OPTIONS,
    features: [
      "Bidirectional JSON ↔ YAML (YAML 1.2 compliant)",
      "JSON → CSV with nested object dot-flattening & RFC 4180 quoting",
      "CSV → JSON with comma/semicolon/tab delimiters & type coercion",
    ],
    run: convertJsonData,
  },
  "regex-tester": {
    slug: "regex-tester",
    name: "Regex Tester",
    shortName: "Regex",
    badge: "Matches & Groups",
    tagline:
      "Test regular expressions live with inline match highlights, capture groups, and replace preview.",
    description:
      "Evaluate JavaScript regular expressions 100% locally with g/i/m/s/u flags, named capture group inspection, live substitution preview, and common dev presets.",
    seoTitle: "Regex Tester — Live Match Highlights, Groups & Replace Tool",
    seoDescription:
      "Test regular expressions locally in your browser with inline match highlighting, numbered and named capture groups, replace preview, and zero uploads.",
    keywords: [
      "regex tester",
      "regular expression debugger",
      "regex capture groups",
      "regex replace preview",
      "client-side regex tool",
    ],
    language: "plain",
    inputLabel: "Test String",
    outputLabel: "Matches",
    inputPlaceholder: "Paste text or logs to test regex matches...",
    sampleInput: REGEX_SAMPLE_INPUT,
    defaultOptions: DEFAULT_REGEX_OPTIONS,
    features: [
      "Live inline match highlighting with g, i, m, s, u flags",
      "Numbered & named capture group breakdown table",
      "Live Replace preview + built-in Logs, Email, IPv4 & UUID presets",
    ],
    run: runRegexPreview,
  },
  "hash-generator": {
    slug: "hash-generator",
    name: "Hash & HMAC Generator",
    shortName: "Hash",
    badge: "SHA · MD5 · HMAC",
    tagline:
      "Compute SHA-256, SHA-512, SHA-384, SHA-1, MD5, and HMAC signatures via Web Crypto.",
    description:
      "Generate cryptographic hashes and HMAC signatures locally in your browser with hex/Base64 output and instant checksum verification.",
    seoTitle: "Hash & HMAC Generator — SHA-256, SHA-512, MD5 & Webhook Signatures",
    seoDescription:
      "Compute SHA-256, SHA-512, SHA-384, SHA-1, MD5, and HMAC-SHA256/512 signatures 100% client-side using Web Crypto with instant expected-hash verification.",
    keywords: [
      "sha256 generator",
      "hmac sha256",
      "md5 hash generator",
      "webhook signature verifier",
      "client-side hash tool",
    ],
    language: "plain",
    inputLabel: "Input Payload",
    outputLabel: "Digests",
    inputPlaceholder: "Paste text or payload to hash locally...",
    sampleInput: HASH_SAMPLE_INPUT,
    defaultOptions: DEFAULT_HASH_OPTIONS,
    features: [
      "SHA-256, SHA-512, SHA-384, SHA-1 & RFC 1321 MD5 in one view",
      "Optional secret key for HMAC-SHA256 & HMAC-SHA512 webhook checks",
      "Hex (lower/UPPER) & Base64 output + instant checksum match verifier",
    ],
    run: runHashPreview,
  },
  timestamp: {
    slug: "timestamp",
    name: "Timestamp & Timezone Converter",
    shortName: "Time",
    badge: "Epoch & ISO",
    tagline:
      "Convert Unix epochs (s/ms/µs/ns) and ISO/SQL dates across Local, UTC, and global timezones.",
    description:
      "Bidirectional Unix epoch and date-string converter with auto-unit detection, relative time deltas, and multi-timezone readouts 100% locally.",
    seoTitle: "Unix Timestamp & Timezone Converter — Epoch, ISO 8601 & UTC",
    seoDescription:
      "Convert Unix timestamps (seconds, milliseconds, microseconds, nanoseconds) to ISO 8601, SQL datetime, and world timezones locally in your browser.",
    keywords: [
      "unix timestamp converter",
      "epoch converter",
      "iso 8601 converter",
      "timezone converter",
      "milliseconds to date",
      "client-side timestamp tool",
    ],
    language: "plain",
    inputLabel: "Epoch / Date",
    outputLabel: "ISO 8601 UTC",
    inputPlaceholder: "Paste Unix epoch or ISO / SQL date string...",
    sampleInput: TIMESTAMP_SAMPLE_INPUT,
    defaultOptions: DEFAULT_TIMESTAMP_OPTIONS,
    features: [
      "Auto-detects Unix seconds, milliseconds, microseconds & nanoseconds",
      "Parses ISO 8601, RFC 2822 & SQL datetimes with UTC/Local toggle",
      "Instant readouts across Local, UTC & 10 major global timezones",
    ],
    run: runTimestampPreview,
  },
  "cron-parser": {
    slug: "cron-parser",
    name: "Cron Expression Explainer",
    shortName: "Cron",
    badge: "Schedule & Runs",
    tagline:
      "Translate 5-field cron expressions and @macros into plain English with upcoming run dates.",
    description:
      "Parse and validate POSIX cron expressions locally with field-by-field explanations, next scheduled run previews in UTC or Local time, and quick presets.",
    seoTitle: "Cron Expression Explainer — Human-Readable Schedule & Next Runs",
    seoDescription:
      "Explain 5-field POSIX cron expressions and @daily/@hourly macros in plain English and preview upcoming UTC or Local run times 100% locally.",
    keywords: [
      "cron expression explainer",
      "cron parser",
      "cron schedule calculator",
      "crontab debugger",
      "next cron runs",
      "client-side cron tool",
    ],
    language: "plain",
    inputLabel: "Cron Expression",
    outputLabel: "Plain-English Summary",
    inputPlaceholder: "e.g. 30 9 * * 1-5 or @daily",
    sampleInput: CRON_SAMPLE_INPUT,
    defaultOptions: DEFAULT_CRON_OPTIONS,
    features: [
      "Plain-English explanation for 5-field POSIX cron & @macros",
      "Field-by-field breakdown supporting ranges, steps, JAN–DEC & SUN–SAT",
      "Calculates next 5, 10, or 20 scheduled runs in UTC or Local time",
    ],
    run: runCronPreview,
  },
  "text-tools": {
    slug: "text-tools",
    name: "Text Cleaner & SQL IN Builder",
    shortName: "List/IN",
    badge: "Dedupe · SQL IN",
    tagline:
      "Clean, deduplicate, sort, change case, and convert raw lists into SQL IN (...) clauses or JSON arrays.",
    description:
      "Transform raw columns of IDs or lines into SQL IN (...) clauses, JSON arrays, CSV, or cleaned lists with deduplication, natural sorting, and case conversion.",
    seoTitle:
      "Text List Cleaner & SQL IN Clause Builder — Dedupe, Sort & Quote",
    seoDescription:
      "Deduplicate, trim, sort, change case, and wrap raw lists into SQL IN ('a', 'b'), numeric SQL IN, JSON arrays, or CSV 100% locally in your browser.",
    keywords: [
      "sql in clause generator",
      "list to sql in",
      "remove duplicate lines",
      "text list cleaner",
      "camel case snake case converter",
      "client-side text tool",
    ],
    language: "plain",
    inputLabel: "Raw List / Text",
    outputLabel: "Cleaned Output",
    inputPlaceholder: "Paste IDs, emails, or lines to clean...",
    sampleInput: TEXT_TOOLS_SAMPLE_INPUT,
    defaultOptions: DEFAULT_TEXT_TOOLS_OPTIONS,
    features: [
      "One-click SQL IN ('a', 'b') & numeric SQL IN (1, 2) with quote escaping",
      "Trim, remove blank lines, deduplicate & Natural / A–Z / Length sort",
      "Convert to JSON Array, CSV, camelCase, snake_case, kebab-case & more",
    ],
    run: runTextToolsPreview,
  },
  generators: {
    slug: "generators",
    name: "UUID & Secret Generator",
    shortName: "UUID",
    badge: "v4 · v7 · Keys",
    tagline:
      "Generate cryptographically secure UUID v7/v4, API keys, hex secrets, and strong passwords.",
    description:
      "Create RFC 9562 time-ordered UUID v7, UUID v4, prefixed Base64URL API keys, hex keys, and rejection-sampled passwords locally using Web Crypto CSPRNG.",
    seoTitle:
      "UUID v4 / v7 & Secret Generator — CSPRNG API Keys & Passwords",
    seoDescription:
      "Generate bulk UUID v7, UUID v4, URL-safe API keys, 256-bit hex secrets, and strong passwords 100% locally using browser crypto.getRandomValues().",
    keywords: [
      "uuid v7 generator",
      "uuid v4 generator",
      "api key generator",
      "jwt secret generator",
      "strong password generator",
      "client-side uuid generator",
    ],
    language: "plain",
    inputLabel: "Generator Type",
    outputLabel: "Generated Values",
    inputPlaceholder: "Generated via browser Web Crypto...",
    sampleInput: GENERATORS_SAMPLE_INPUT,
    defaultOptions: DEFAULT_GENERATORS_OPTIONS,
    features: [
      "RFC 9562 time-ordered UUID v7 & RFC 4122 UUID v4 with bulk output",
      "Prefixed URL-safe API keys & 128–512 bit cryptographic hex secrets",
      "Unbiased CSPRNG passwords with live Shannon entropy bit readout",
    ],
    run: runGeneratorsPreview,
  },
};

export const TOOLS: ReadonlyArray<AnyToolDefinition> = [
  TOOL_REGISTRY["sql-formatter"],
  TOOL_REGISTRY["json-formatter"],
  TOOL_REGISTRY["xml-formatter"],
  TOOL_REGISTRY["url-encoder"],
  TOOL_REGISTRY["string-compare"],
  TOOL_REGISTRY["jwt-decoder"],
  TOOL_REGISTRY["base64"],
  TOOL_REGISTRY["json-converter"],
  TOOL_REGISTRY["regex-tester"],
  TOOL_REGISTRY["hash-generator"],
  TOOL_REGISTRY.timestamp,
  TOOL_REGISTRY["cron-parser"],
  TOOL_REGISTRY["text-tools"],
  TOOL_REGISTRY.generators,
];

export const TOOL_SLUGS: ReadonlyArray<ToolSlug> = TOOLS.map((tool) => tool.slug);

export function isToolSlug(value: string): value is ToolSlug {
  return Object.prototype.hasOwnProperty.call(TOOL_REGISTRY, value);
}

export function getToolBySlug(slug: string): AnyToolDefinition | undefined {
  if (!isToolSlug(slug)) {
    return undefined;
  }
  return TOOL_REGISTRY[slug];
}
