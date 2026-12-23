"use client";

import { useCallback, useMemo, useState } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatBytes, measureText } from "@/tools/metrics";
import { getFormatDebounceMs } from "@/tools/performance";
import {
  DEFAULT_TEXT_TOOLS_OPTIONS,
  TEXT_TOOLS_SAMPLE_INPUT,
  transformTextList,
} from "@/tools/textTools";
import type {
  EditorLanguage,
  TextCaseMode,
  TextOutputFormat,
  TextSortMode,
  TextToolsOptions,
} from "@/tools/types";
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

const OUTPUT_FORMATS: ReadonlyArray<{
  value: TextOutputFormat;
  label: string;
}> = [
  { value: "sql-in-string", label: "SQL IN ('a')" },
  { value: "sql-in-number", label: "SQL IN (1)" },
  { value: "lines", label: "Plain Lines" },
  { value: "json-array", label: "JSON Array" },
  { value: "csv", label: "CSV" },
  { value: "quoted-lines", label: "'Quoted'," },
];

const SORT_MODES: ReadonlyArray<{ value: TextSortMode; label: string }> = [
  { value: "none", label: "Original" },
  { value: "natural", label: "Natural" },
  { value: "asc", label: "A → Z" },
  { value: "desc", label: "Z → A" },
  { value: "length", label: "Length" },
];

const CASE_MODES: ReadonlyArray<{ value: TextCaseMode; label: string }> = [
  { value: "keep", label: "Keep Case" },
  { value: "lower", label: "lowercase" },
  { value: "upper", label: "UPPERCASE" },
  { value: "title", label: "Title Case" },
  { value: "camel", label: "camelCase" },
  { value: "pascal", label: "PascalCase" },
  { value: "snake", label: "snake_case" },
  { value: "kebab", label: "kebab-case" },
];

export function TextToolsWorkbench() {
  const [input, setInput] = useState<string>("");
  const [options, setOptions] = useState<TextToolsOptions>(
    DEFAULT_TEXT_TOOLS_OPTIONS,
  );
  const [copied, setCopied] = useState(false);
  const [pasteHint, setPasteHint] = useState<string | null>(null);

  const debounceMs = getFormatDebounceMs(input.length);
  const { debouncedValue: debouncedInput, flush: flushInput } =
    useDebouncedValue(input, debounceMs);

  const result = useMemo(
    () => transformTextList(debouncedInput, options),
    [debouncedInput, options],
  );

  const outputLanguage: EditorLanguage =
    options.outputFormat === "sql-in-string" ||
    options.outputFormat === "sql-in-number"
      ? "sql"
      : options.outputFormat === "json-array"
        ? "json"
        : "plain";

  const inputMetrics = useMemo(() => measureText(input), [input]);
  const outputMetrics = useMemo(
    () => measureText(result.output),
    [result.output],
  );

  const handleCopy = useCallback(async () => {
    const fresh = transformTextList(input, options).output;
    flushInput();
    if (!fresh) return;
    try {
      await navigator.clipboard.writeText(fresh);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  }, [flushInput, input, options]);

  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setInput(text);
        setPasteHint(null);
      }
    } catch {
      setPasteHint("Clipboard blocked — paste directly with ⌘V / Ctrl+V.");
      setTimeout(() => setPasteHint(null), 3200);
    }
  }, []);

  const handleSwap = useCallback(() => {
    const fresh = transformTextList(input, options).output;
    flushInput();
    if (!fresh) return;
    setInput(fresh);
  }, [flushInput, input, options]);

  return (
    <section
      className="workbench"
      aria-label="Text Cleaner & SQL IN Builder"
    >
      <div className="workbench-toolbar">
        <div className="toolbar-controls">
          <div className="control-group">
            <label className="control-label" htmlFor="text-output-format">
              Format
            </label>
            <select
              id="text-output-format"
              className="select-input"
              value={options.outputFormat}
              onChange={(e) =>
                setOptions((prev) => ({
                  ...prev,
                  outputFormat: e.target.value as TextOutputFormat,
                }))
              }
            >
              {OUTPUT_FORMATS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label className="control-label" htmlFor="text-sort-mode">
              Sort
            </label>
            <select
              id="text-sort-mode"
              className="select-input"
              value={options.sortMode}
              onChange={(e) =>
                setOptions((prev) => ({
                  ...prev,
                  sortMode: e.target.value as TextSortMode,
                }))
              }
            >
              {SORT_MODES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label className="control-label" htmlFor="text-case-mode">
              Case
            </label>
            <select
              id="text-case-mode"
              className="select-input"
              value={options.caseMode}
              onChange={(e) =>
                setOptions((prev) => ({
                  ...prev,
                  caseMode: e.target.value as TextCaseMode,
                }))
              }
            >
              {CASE_MODES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <span className="control-label">Split</span>
            <div className="segmented" role="group" aria-label="Input split mode">
              <button
                type="button"
                className="segmented-btn"
                data-active={options.splitMode === "newline"}
                onClick={() =>
                  setOptions((prev) => ({ ...prev, splitMode: "newline" }))
                }
              >
                Lines
              </button>
              <button
                type="button"
                className="segmented-btn"
                data-active={options.splitMode === "smart"}
                onClick={() =>
                  setOptions((prev) => ({ ...prev, splitMode: "smart" }))
                }
                title="Split on newlines, commas, semicolons, and tabs"
              >
                Smart (, ; ⇥)
              </button>
            </div>
          </div>
        </div>

        <div className="toolbar-actions">
          <button
            type="button"
            className="btn"
            onClick={() => {
              setOptions(DEFAULT_TEXT_TOOLS_OPTIONS);
              setInput(TEXT_TOOLS_SAMPLE_INPUT);
            }}
          >
            <SparkleIcon />
            <span>Sample</span>
          </button>
          <button type="button" className="btn" onClick={handlePaste}>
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
            disabled={!result.output}
          >
            <SwapIcon />
            <span>Swap</span>
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setInput("")}
            disabled={!input}
          >
            <TrashIcon />
            <span>Clear</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleCopy}
            disabled={!result.output}
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>

      {/* Cleaning Toggles Bar */}
      <div className="text-toggles-bar">
        <label className="checkbox-pill">
          <input
            type="checkbox"
            checked={options.trim}
            onChange={(e) =>
              setOptions((prev) => ({ ...prev, trim: e.target.checked }))
            }
          />
          <span>Trim whitespace</span>
        </label>
        <label className="checkbox-pill">
          <input
            type="checkbox"
            checked={options.removeEmpty}
            onChange={(e) =>
              setOptions((prev) => ({ ...prev, removeEmpty: e.target.checked }))
            }
          />
          <span>Remove empty</span>
        </label>
        <label className="checkbox-pill">
          <input
            type="checkbox"
            checked={options.deduplicate}
            onChange={(e) =>
              setOptions((prev) => ({ ...prev, deduplicate: e.target.checked }))
            }
          />
          <span>Deduplicate</span>
        </label>
        {options.deduplicate ? (
          <label className="checkbox-pill">
            <input
              type="checkbox"
              checked={options.caseSensitiveDedupe}
              onChange={(e) =>
                setOptions((prev) => ({
                  ...prev,
                  caseSensitiveDedupe: e.target.checked,
                }))
              }
            />
            <span>Case-sensitive dedupe</span>
          </label>
        ) : null}

        <div className="text-stats-pills">
          <span className="pane-badge">
            {result.stats.inputCount} → {result.stats.outputCount} items
          </span>
          {result.stats.removedDuplicates > 0 ? (
            <span className="pane-badge">
              -{result.stats.removedDuplicates} dupes
            </span>
          ) : null}
          {result.stats.removedEmpty > 0 ? (
            <span className="pane-badge">
              -{result.stats.removedEmpty} blank
            </span>
          ) : null}
        </div>
      </div>

      {pasteHint ? (
        <div className="error-banner" role="status">
          <AlertIcon />
          <div className="error-banner-body">
            <span className="error-banner-msg">{pasteHint}</span>
          </div>
        </div>
      ) : null}

      <div className="editor-split">
        <div className="editor-pane">
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-title">Raw List / Text</span>
              <span className="pane-badge">INPUT</span>
            </div>
            <span className="pane-metrics">
              {inputMetrics.lines} ln · {inputMetrics.chars} ch ·{" "}
              {formatBytes(inputMetrics.bytes)}
            </span>
          </div>
          <div className="editor-host">
            <CodeEditor
              value={input}
              onChange={setInput}
              language="plain"
              placeholder={"ord_1001\nord_1002\nord_1003"}
              ariaLabel="Raw list input"
            />
          </div>
        </div>

        <div className="editor-pane">
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-title">Cleaned Output</span>
              <span className="pane-badge">
                {outputLanguage.toUpperCase()}
              </span>
            </div>
            <span className="pane-metrics">
              {outputMetrics.lines} ln · {outputMetrics.chars} ch ·{" "}
              {formatBytes(outputMetrics.bytes)}
            </span>
          </div>
          <div className="editor-host">
            <CodeEditor
              value={result.output}
              readOnly
              language={outputLanguage}
              placeholder="Formatted list or SQL IN (...) clause appears here..."
              ariaLabel="Cleaned output"
            />
          </div>
        </div>
      </div>

      <div className="workbench-footer">
        <span className="status-indicator" data-state="ok">
          <span className="status-dot" />
          <span>
            {result.stats.outputCount} item
            {result.stats.outputCount === 1 ? "" : "s"} ready
          </span>
        </span>
        <span>Processed locally in browser · Single quotes auto-escaped for SQL</span>
      </div>
    </section>
  );
}
