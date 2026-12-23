"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { DEFAULT_BASE64_OPTIONS, transformBase64 } from "@/tools/base64";
import { formatJson, DEFAULT_JSON_OPTIONS } from "@/tools/json";
import {
  convertJsonData,
  DEFAULT_JSON_CONVERTER_OPTIONS,
  flipConvertDirection,
  JSON_CONVERT_DIRECTIONS,
  JSON_CONVERTER_SAMPLES,
} from "@/tools/jsonConverter";
import { formatBytes, measureText } from "@/tools/metrics";
import { getFormatDebounceMs, isLargePayload } from "@/tools/performance";
import { TOOL_REGISTRY } from "@/tools/registry";
import {
  DEFAULT_SQL_OPTIONS,
  detectSqlDialect,
  formatSql,
  SQL_DIALECTS,
  SQL_KEYWORD_CASES,
} from "@/tools/sql";
import type {
  Base64Options,
  CsvDelimiter,
  EditorLanguage,
  FormatResult,
  IndentOption,
  JsonConvertDirection,
  JsonConverterOptions,
  JsonFormatterOptions,
  SqlDialect,
  SqlFormatterOptions,
  SqlKeywordCase,
  ToolSlug,
  UrlEncoderOptions,
  XmlFormatterOptions,
} from "@/tools/types";
import { DEFAULT_URL_OPTIONS, transformUrl } from "@/tools/url";
import { DEFAULT_XML_OPTIONS, formatXml } from "@/tools/xml";
import { CodeEditor } from "./CodeEditor";
import { replayClassAnimation } from "./motion";
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  PasteIcon,
  SparkleIcon,
  SwapIcon,
  TrashIcon,
} from "./Icons";

const INDENT_CHOICES: ReadonlyArray<{ value: IndentOption; label: string }> = [
  { value: "2", label: "2 sp" },
  { value: "4", label: "4 sp" },
  { value: "tab", label: "Tab" },
];

interface ToolWorkbenchProps {
  slug: Exclude<
    ToolSlug,
    | "string-compare"
    | "jwt-decoder"
    | "regex-tester"
    | "hash-generator"
    | "timestamp"
    | "cron-parser"
    | "text-tools"
    | "generators"
  >;
}

export function ToolWorkbench({ slug }: ToolWorkbenchProps) {
  const tool = TOOL_REGISTRY[slug];

  const [input, setInput] = useState<string>("");
  const [sqlOptions, setSqlOptions] =
    useState<SqlFormatterOptions>(DEFAULT_SQL_OPTIONS);
  const [jsonOptions, setJsonOptions] =
    useState<JsonFormatterOptions>(DEFAULT_JSON_OPTIONS);
  const [xmlOptions, setXmlOptions] =
    useState<XmlFormatterOptions>(DEFAULT_XML_OPTIONS);
  const [urlOptions, setUrlOptions] =
    useState<UrlEncoderOptions>(DEFAULT_URL_OPTIONS);
  const [base64Options, setBase64Options] = useState<Base64Options>(
    DEFAULT_BASE64_OPTIONS,
  );
  const [convertOptions, setConvertOptions] = useState<JsonConverterOptions>(
    DEFAULT_JSON_CONVERTER_OPTIONS,
  );

  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 3200);
  }, []);

  const runTool = useCallback(
    (source: string): FormatResult => {
      switch (slug) {
        case "sql-formatter":
          return formatSql(source, sqlOptions);
        case "json-formatter":
          return formatJson(source, jsonOptions);
        case "xml-formatter":
          return formatXml(source, xmlOptions);
        case "url-encoder":
          return transformUrl(source, urlOptions);
        case "base64":
          return transformBase64(source, base64Options);
        case "json-converter":
          return convertJsonData(source, convertOptions);
      }
    },
    [
      slug,
      sqlOptions,
      jsonOptions,
      xmlOptions,
      urlOptions,
      base64Options,
      convertOptions,
    ],
  );

  const manualMode = isLargePayload(input.length);
  const debounceMs = getFormatDebounceMs(input.length);
  const {
    debouncedValue: settledInput,
    isPending,
    flush,
  } = useDebouncedValue(input, debounceMs, manualMode);

  const result = useMemo<FormatResult>(
    () => runTool(settledInput),
    [runTool, settledInput],
  );

  const effectiveSqlDialect = useMemo<SqlDialect | undefined>(() => {
    if (slug !== "sql-formatter") {
      return undefined;
    }
    return sqlOptions.dialect === "auto"
      ? detectSqlDialect(settledInput)
      : sqlOptions.dialect;
  }, [slug, sqlOptions.dialect, settledInput]);

  const output = result.ok ? result.output : "";
  const inputMetrics = useMemo(() => measureText(settledInput), [settledInput]);
  const outputMetrics = useMemo(() => measureText(output), [output]);

  const handleLoadSample = useCallback(() => {
    const sample =
      slug === "json-converter"
        ? JSON_CONVERTER_SAMPLES[convertOptions.direction]
        : tool.sampleInput;
    setInput(sample);
    flush(sample);
    if (slug === "url-encoder") {
      setUrlOptions((prev) => ({ ...prev, mode: "encode" }));
    } else if (slug === "base64") {
      setBase64Options((prev) => ({ ...prev, mode: "encode" }));
    }
  }, [convertOptions.direction, flush, slug, tool.sampleInput]);

  const handlePaste = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard?.readText) {
      showNotice("Clipboard read is unavailable in this browser. Use Cmd/Ctrl+V in the input editor.");
      return;
    }

    try {
      const text = await navigator.clipboard.readText();
      setInput(text);
    } catch {
      showNotice("Clipboard permission denied. Press Cmd/Ctrl+V directly in the input editor.");
    }
  }, [showNotice]);

  const handleSwap = useCallback(() => {
    const fresh = isPending ? runTool(input) : result;
    const nextOutput = fresh.ok ? fresh.output : "";
    if (!nextOutput) {
      return;
    }
    setInput(nextOutput);
    flush(nextOutput);
    if (slug === "url-encoder") {
      setUrlOptions((prev) => ({
        ...prev,
        mode: prev.mode === "encode" ? "decode" : "encode",
      }));
    } else if (slug === "base64") {
      setBase64Options((prev) => ({
        ...prev,
        mode: prev.mode === "encode" ? "decode" : "encode",
      }));
    } else if (slug === "json-converter") {
      setConvertOptions((prev) => ({
        ...prev,
        direction: flipConvertDirection(prev.direction),
      }));
    }
  }, [flush, input, isPending, result, runTool, slug]);

  const handleClear = useCallback(() => {
    setInput("");
    flush("");
  }, [flush]);

  const handleCopy = useCallback(async () => {
    const fresh = isPending ? runTool(input) : result;
    if (isPending) {
      flush();
    }
    const textToCopy = fresh.ok ? fresh.output : "";
    if (!textToCopy) {
      return;
    }

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      showNotice("Unable to copy automatically. Select output text and press Cmd/Ctrl+C.");
    }
  }, [flush, input, isPending, result, runTool, showNotice]);

  const statusState = isPending
    ? "pending"
    : !result.ok
      ? "error"
      : input.length === 0
        ? "idle"
        : "ok";

  const statusText = isPending
    ? manualMode
      ? "Paused · Click Format Now"
      : "Updating…"
    : !result.ok
      ? "Invalid Input"
      : (result.statusLabel ?? "Ready");

  const indentDisabled =
    (slug === "json-formatter" && jsonOptions.mode === "minify") ||
    (slug === "xml-formatter" && xmlOptions.mode === "minify");

  const inputLanguage: EditorLanguage =
    slug === "json-converter"
      ? convertOptions.direction.startsWith("json-")
        ? "json"
        : "plain"
      : tool.language;

  const outputLanguage: EditorLanguage =
    slug === "json-converter"
      ? convertOptions.direction.endsWith("-json")
        ? "json"
        : "plain"
      : tool.language;

  return (
    <section className="workbench" aria-label={`${tool.name} workbench`}>
      {/* Control Toolbar */}
      <div className="workbench-toolbar">
        <div className="toolbar-group" role="group" aria-label="Tool options">
          {slug === "sql-formatter" && (
            <>
              <label className="control-field">
                <span className="control-label">Dialect</span>
                <select
                  className="select-control"
                  value={sqlOptions.dialect}
                  onChange={(e) =>
                    setSqlOptions((prev) => ({
                      ...prev,
                      dialect: e.target.value as SqlDialect,
                    }))
                  }
                >
                  {SQL_DIALECTS.map((dialect) => (
                    <option key={dialect.value} value={dialect.value}>
                      {dialect.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="control-field">
                <span className="control-label">Indent</span>
                <div className="segmented" role="group" aria-label="Indentation">
                  {INDENT_CHOICES.map((choice) => (
                    <button
                      key={choice.value}
                      type="button"
                      className="segmented-btn"
                      data-active={sqlOptions.indent === choice.value}
                      onClick={() =>
                        setSqlOptions((prev) => ({
                          ...prev,
                          indent: choice.value,
                        }))
                      }
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="control-field">
                <span className="control-label">Keywords</span>
                <div className="segmented" role="group" aria-label="Keyword case">
                  {SQL_KEYWORD_CASES.map((kc) => (
                    <button
                      key={kc.value}
                      type="button"
                      className="segmented-btn"
                      data-active={sqlOptions.keywordCase === kc.value}
                      onClick={() =>
                        setSqlOptions((prev) => ({
                          ...prev,
                          keywordCase: kc.value as SqlKeywordCase,
                        }))
                      }
                    >
                      {kc.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {slug === "json-formatter" && (
            <>
              <div className="control-field">
                <span className="control-label">Mode</span>
                <div className="segmented" role="group" aria-label="JSON mode">
                  <button
                    type="button"
                    className="segmented-btn"
                    data-active={jsonOptions.mode === "prettify"}
                    onClick={() =>
                      setJsonOptions((prev) => ({ ...prev, mode: "prettify" }))
                    }
                  >
                    Prettify
                  </button>
                  <button
                    type="button"
                    className="segmented-btn"
                    data-active={jsonOptions.mode === "minify"}
                    onClick={() =>
                      setJsonOptions((prev) => ({ ...prev, mode: "minify" }))
                    }
                  >
                    Minify
                  </button>
                </div>
              </div>

              <div className="control-field">
                <span className="control-label">Indent</span>
                <div className="segmented" role="group" aria-label="Indentation">
                  {INDENT_CHOICES.map((choice) => (
                    <button
                      key={choice.value}
                      type="button"
                      className="segmented-btn"
                      disabled={indentDisabled}
                      data-active={jsonOptions.indent === choice.value}
                      onClick={() =>
                        setJsonOptions((prev) => ({
                          ...prev,
                          indent: choice.value,
                        }))
                      }
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className="toggle-chip"
                role="switch"
                aria-checked={jsonOptions.sortKeys}
                data-checked={jsonOptions.sortKeys}
                onClick={() =>
                  setJsonOptions((prev) => ({
                    ...prev,
                    sortKeys: !prev.sortKeys,
                  }))
                }
              >
                <span className="toggle-indicator" aria-hidden="true">
                  {jsonOptions.sortKeys ? "✓" : ""}
                </span>
                <span>Sort keys</span>
              </button>
            </>
          )}

          {slug === "xml-formatter" && (
            <>
              <div className="control-field">
                <span className="control-label">Mode</span>
                <div className="segmented" role="group" aria-label="XML mode">
                  <button
                    type="button"
                    className="segmented-btn"
                    data-active={xmlOptions.mode === "prettify"}
                    onClick={() =>
                      setXmlOptions((prev) => ({ ...prev, mode: "prettify" }))
                    }
                  >
                    Prettify
                  </button>
                  <button
                    type="button"
                    className="segmented-btn"
                    data-active={xmlOptions.mode === "minify"}
                    onClick={() =>
                      setXmlOptions((prev) => ({ ...prev, mode: "minify" }))
                    }
                  >
                    Minify
                  </button>
                </div>
              </div>

              <div className="control-field">
                <span className="control-label">Indent</span>
                <div className="segmented" role="group" aria-label="Indentation">
                  {INDENT_CHOICES.map((choice) => (
                    <button
                      key={choice.value}
                      type="button"
                      className="segmented-btn"
                      disabled={indentDisabled}
                      data-active={xmlOptions.indent === choice.value}
                      onClick={() =>
                        setXmlOptions((prev) => ({
                          ...prev,
                          indent: choice.value,
                        }))
                      }
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className="toggle-chip"
                role="switch"
                aria-checked={xmlOptions.inlineText}
                data-checked={xmlOptions.inlineText}
                disabled={xmlOptions.mode === "minify"}
                onClick={() =>
                  setXmlOptions((prev) => ({
                    ...prev,
                    inlineText: !prev.inlineText,
                  }))
                }
              >
                <span className="toggle-indicator" aria-hidden="true">
                  {xmlOptions.inlineText ? "✓" : ""}
                </span>
                <span>Inline text</span>
              </button>
            </>
          )}

          {slug === "url-encoder" && (
            <>
              <div className="control-field">
                <span className="control-label">Action</span>
                <div className="segmented" role="group" aria-label="URL action">
                  <button
                    type="button"
                    className="segmented-btn"
                    data-active={urlOptions.mode === "encode"}
                    onClick={() =>
                      setUrlOptions((prev) => ({ ...prev, mode: "encode" }))
                    }
                  >
                    Encode
                  </button>
                  <button
                    type="button"
                    className="segmented-btn"
                    data-active={urlOptions.mode === "decode"}
                    onClick={() =>
                      setUrlOptions((prev) => ({ ...prev, mode: "decode" }))
                    }
                  >
                    Decode
                  </button>
                </div>
              </div>

              <div className="control-field">
                <span className="control-label">Scope</span>
                <div className="segmented" role="group" aria-label="URL scope">
                  <button
                    type="button"
                    className="segmented-btn"
                    data-active={urlOptions.scope === "component"}
                    onClick={() =>
                      setUrlOptions((prev) => ({ ...prev, scope: "component" }))
                    }
                  >
                    Component
                  </button>
                  <button
                    type="button"
                    className="segmented-btn"
                    data-active={urlOptions.scope === "full"}
                    onClick={() =>
                      setUrlOptions((prev) => ({ ...prev, scope: "full" }))
                    }
                  >
                    Full URI
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="toggle-chip"
                role="switch"
                aria-checked={urlOptions.spaceAsPlus}
                data-checked={urlOptions.spaceAsPlus}
                onClick={() =>
                  setUrlOptions((prev) => ({
                    ...prev,
                    spaceAsPlus: !prev.spaceAsPlus,
                  }))
                }
              >
                <span className="toggle-indicator" aria-hidden="true">
                  {urlOptions.spaceAsPlus ? "✓" : ""}
                </span>
                <span>Space as +</span>
              </button>
            </>
          )}

          {slug === "base64" && (
            <>
              <div className="control-field">
                <span className="control-label">Action</span>
                <div className="segmented" role="group" aria-label="Base64 action">
                  <button
                    type="button"
                    className="segmented-btn"
                    data-active={base64Options.mode === "encode"}
                    onClick={() =>
                      setBase64Options((prev) => ({ ...prev, mode: "encode" }))
                    }
                  >
                    Encode
                  </button>
                  <button
                    type="button"
                    className="segmented-btn"
                    data-active={base64Options.mode === "decode"}
                    onClick={() =>
                      setBase64Options((prev) => ({ ...prev, mode: "decode" }))
                    }
                  >
                    Decode
                  </button>
                </div>
              </div>

              <div className="control-field">
                <span className="control-label">Variant</span>
                <div className="segmented" role="group" aria-label="Base64 variant">
                  <button
                    type="button"
                    className="segmented-btn"
                    data-active={base64Options.variant === "standard"}
                    onClick={() =>
                      setBase64Options((prev) => ({
                        ...prev,
                        variant: "standard",
                      }))
                    }
                  >
                    Standard
                  </button>
                  <button
                    type="button"
                    className="segmented-btn"
                    data-active={base64Options.variant === "url"}
                    onClick={() =>
                      setBase64Options((prev) => ({ ...prev, variant: "url" }))
                    }
                  >
                    URL-safe
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="toggle-chip"
                role="switch"
                aria-checked={base64Options.noPadding}
                data-checked={base64Options.noPadding}
                disabled={base64Options.mode === "decode"}
                onClick={() =>
                  setBase64Options((prev) => ({
                    ...prev,
                    noPadding: !prev.noPadding,
                  }))
                }
              >
                <span className="toggle-indicator" aria-hidden="true">
                  {base64Options.noPadding ? "✓" : ""}
                </span>
                <span>No padding</span>
              </button>

              <button
                type="button"
                className="toggle-chip"
                role="switch"
                aria-checked={base64Options.lineWrap}
                data-checked={base64Options.lineWrap}
                disabled={base64Options.mode === "decode"}
                onClick={() =>
                  setBase64Options((prev) => ({
                    ...prev,
                    lineWrap: !prev.lineWrap,
                  }))
                }
              >
                <span className="toggle-indicator" aria-hidden="true">
                  {base64Options.lineWrap ? "✓" : ""}
                </span>
                <span>Wrap 76</span>
              </button>
            </>
          )}

          {slug === "json-converter" && (
            <>
              <div className="control-field">
                <span className="control-label">Mode</span>
                <div className="segmented" role="group" aria-label="Conversion direction">
                  {JSON_CONVERT_DIRECTIONS.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      className="segmented-btn"
                      data-active={convertOptions.direction === item.value}
                      onClick={() =>
                        setConvertOptions((prev) => ({
                          ...prev,
                          direction: item.value as JsonConvertDirection,
                        }))
                      }
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {convertOptions.direction !== "json-to-csv" && (
                <div className="control-field">
                  <span className="control-label">Indent</span>
                  <div className="segmented" role="group" aria-label="Indentation">
                    {(["2", "4"] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        className="segmented-btn"
                        data-active={convertOptions.indent === sp}
                        onClick={() =>
                          setConvertOptions((prev) => ({ ...prev, indent: sp }))
                        }
                      >
                        {sp} sp
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(convertOptions.direction === "json-to-csv" ||
                convertOptions.direction === "csv-to-json") && (
                <label className="control-field">
                  <span className="control-label">Delimiter</span>
                  <select
                    className="select-control"
                    value={convertOptions.csvDelimiter}
                    onChange={(e) =>
                      setConvertOptions((prev) => ({
                        ...prev,
                        csvDelimiter: e.target.value as CsvDelimiter,
                      }))
                    }
                  >
                    <option value=",">Comma (,)</option>
                    <option value=";">Semicolon (;)</option>
                    <option value={"\t"}>Tab (\t)</option>
                  </select>
                </label>
              )}

              {convertOptions.direction === "csv-to-json" && (
                <button
                  type="button"
                  className="toggle-chip"
                  role="switch"
                  aria-checked={convertOptions.coerceTypes}
                  data-checked={convertOptions.coerceTypes}
                  onClick={() =>
                    setConvertOptions((prev) => ({
                      ...prev,
                      coerceTypes: !prev.coerceTypes,
                    }))
                  }
                >
                  <span className="toggle-indicator" aria-hidden="true">
                    {convertOptions.coerceTypes ? "✓" : ""}
                  </span>
                  <span>Parse types</span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Utility Action Buttons */}
        <div className="toolbar-group" role="group" aria-label="Editor actions">
          <button
            type="button"
            className="btn"
            onClick={handleLoadSample}
            title="Load sample payload"
          >
            <SparkleIcon />
            <span>Sample</span>
          </button>

          <button
            type="button"
            className="btn"
            onClick={handlePaste}
            title="Paste from clipboard"
          >
            <PasteIcon />
            <span>Paste</span>
          </button>

          <button
            type="button"
            className="btn btn-swap"
            onClick={(event) => {
              replayClassAnimation(event.currentTarget, "is-spinning");
              handleSwap();
            }}
            disabled={!output && !isPending}
            title={
              slug === "url-encoder" || slug === "base64"
                ? "Move output to input and flip Encode/Decode"
                : "Move formatted output back to input"
            }
          >
            <SwapIcon />
            <span>Swap</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleClear}
            disabled={input.length === 0}
            title="Clear input and output"
          >
            <TrashIcon />
            <span>Clear</span>
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleCopy}
            disabled={!output && !isPending}
            title="Copy output to clipboard"
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>

      {/* Large Payload Manual Guardrail Banner */}
      {manualMode && isPending && (
        <div className="large-payload-banner" role="status">
          <span>
            Large payload ({formatBytes(input.length)}+) — live auto-formatting
            paused to keep editing responsive.
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => flush()}
          >
            Format Now
          </button>
        </div>
      )}

      {/* Inline Error Banner */}
      {!isPending && !result.ok && (
        <div className="error-banner" role="alert">
          <AlertIcon />
          <div className="error-banner-body">
            <span className="error-banner-title">Validation Error</span>
            {result.error.line !== undefined && (
              <span className="error-location">
                Line {result.error.line}
                {result.error.column !== undefined
                  ? `, Col ${result.error.column}`
                  : ""}
              </span>
            )}
            <span className="error-message">{result.error.message}</span>
          </div>
        </div>
      )}

      {/* Optional Clipboard Notice */}
      {notice && (
        <div className="notice-banner" role="status">
          <span>{notice}</span>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Side-by-Side CodeMirror 6 Panes */}
      <div className="editor-split">
        <div className="editor-pane">
          <div className="pane-header">
            <span className="pane-title">
              <span>{tool.inputLabel}</span>
              <span className="pane-lang-tag">{inputLanguage}</span>
            </span>
            <span className="pane-mini-metrics">
              {inputMetrics.lines} ln · {inputMetrics.chars} ch ·{" "}
              {formatBytes(inputMetrics.bytes)}
            </span>
          </div>
          <div className="editor-host">
            <CodeEditor
              value={input}
              onChange={setInput}
              language={inputLanguage}
              sqlDialect={effectiveSqlDialect}
              placeholder={
                slug === "json-converter"
                  ? convertOptions.direction === "yaml-to-json"
                    ? "id: 100\nname: Alex"
                    : convertOptions.direction === "csv-to-json"
                      ? "id,name\n100,Alex"
                      : '{"id": 100, "name": "Alex"}'
                  : tool.inputPlaceholder
              }
              ariaLabel={tool.inputLabel}
            />
          </div>
        </div>

        <div className="editor-pane">
          <div className="pane-header">
            <span className="pane-title">
              <span>{tool.outputLabel}</span>
              <span className="pane-lang-tag">Read-only</span>
            </span>
            <span className="pane-mini-metrics">
              {outputMetrics.lines} ln · {outputMetrics.chars} ch ·{" "}
              {formatBytes(outputMetrics.bytes)}
            </span>
          </div>
          <div className="editor-host">
            <CodeEditor
              value={output}
              language={outputLanguage}
              sqlDialect={effectiveSqlDialect}
              readOnly
              placeholder="Formatted output will appear here..."
              ariaLabel={tool.outputLabel}
            />
          </div>
        </div>
      </div>

      {/* Live Status Footer */}
      <div className="workbench-footer" aria-live="polite">
        <span className="status-pill" data-state={statusState}>
          <span className="status-dot" aria-hidden="true" />
          <span>{statusText}</span>
        </span>

        <div className="footer-metrics-row">
          <span className="metric-group">
            <span className="metric-label">Input:</span>
            <span className="metric-value">
              {inputMetrics.lines} lines · {inputMetrics.chars} chars ·{" "}
              {formatBytes(inputMetrics.bytes)}
            </span>
          </span>
          <span className="metric-group">
            <span className="metric-label">Output:</span>
            <span className="metric-value">
              {outputMetrics.lines} lines · {outputMetrics.chars} chars ·{" "}
              {formatBytes(outputMetrics.bytes)}
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
