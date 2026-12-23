"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import {
  collapseSplitRows,
  collapseUnifiedRows,
  COMPARE_FORMATS,
  COMPARE_SAMPLES,
  computeCompareResult,
  DEFAULT_COMPARE_OPTIONS,
  type CompareSamplePair,
  type DiffTokenSegment,
  type DisplaySplitItem,
  type DisplayUnifiedItem,
} from "@/tools/compare";
import { formatBytes, measureText } from "@/tools/metrics";
import {
  getCompareDebounceMs,
  isLargePayload,
  shouldAutoCollapseDiff,
} from "@/tools/performance";
import { detectSqlDialect } from "@/tools/sql";
import type {
  CompareFormatMode,
  CompareOptions,
  EditorLanguage,
} from "@/tools/types";
import { CodeEditor } from "./CodeEditor";
import { replayClassAnimation } from "./motion";
import {
  AlertIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  PasteIcon,
  SparkleIcon,
  SwapIcon,
  TrashIcon,
} from "./Icons";

function renderSegments(
  segments: ReadonlyArray<DiffTokenSegment> | undefined,
  fallbackText: string | null,
  markClass: "diff-mark-del" | "diff-mark-add",
) {
  if (fallbackText === null) {
    return "\u00a0";
  }
  if (!segments || segments.length === 0) {
    return fallbackText.length > 0 ? fallbackText : "\u00a0";
  }

  return segments.map((seg, idx) =>
    seg.changed ? (
      <mark key={idx} className={markClass}>
        {seg.text}
      </mark>
    ) : (
      <span key={idx}>{seg.text}</span>
    ),
  );
}

interface CompareInputs {
  left: string;
  right: string;
}

export function CompareWorkbench() {
  const [inputs, setInputs] = useState<CompareInputs>({
    left: "",
    right: "",
  });
  const [options, setOptions] = useState<CompareOptions>(DEFAULT_COMPARE_OPTIONS);
  const [userChangesOnly, setUserChangesOnly] = useState<boolean | null>(null);
  const [editorsCollapsed, setEditorsCollapsed] = useState(false);
  const [activeHunk, setActiveHunk] = useState<number>(0);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const leftInput = inputs.left;
  const rightInput = inputs.right;

  const setLeftInput = useCallback((nextLeft: string) => {
    setInputs((prev) => ({ ...prev, left: nextLeft }));
  }, []);

  const setRightInput = useCallback((nextRight: string) => {
    setInputs((prev) => ({ ...prev, right: nextRight }));
  }, []);

  const copyTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const diffContainerRef = useRef<HTMLDivElement | null>(null);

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

  const totalChars = leftInput.length + rightInput.length;
  const manualMode = isLargePayload(totalChars);
  const debounceMs = getCompareDebounceMs(totalChars);
  const {
    debouncedValue: settledInputs,
    isPending,
    flush,
  } = useDebouncedValue(inputs, debounceMs, manualMode);

  const compare = useMemo(
    () =>
      computeCompareResult(settledInputs.left, settledInputs.right, options),
    [settledInputs.left, settledInputs.right, options],
  );

  const editorLanguage: EditorLanguage =
    compare.effectiveFormat === "text" ? "plain" : compare.effectiveFormat;

  const detectedSqlDialect = useMemo(
    () =>
      editorLanguage === "sql"
        ? detectSqlDialect(settledInputs.left || settledInputs.right)
        : undefined,
    [editorLanguage, settledInputs.left, settledInputs.right],
  );

  const effectiveChangesOnly = shouldAutoCollapseDiff(
    compare.splitRows.length,
    compare.stats.identical,
    userChangesOnly,
  );
  const isAutoCollapsed = userChangesOnly === null && effectiveChangesOnly;

  const splitDisplayItems = useMemo<DisplaySplitItem[]>(() => {
    if (effectiveChangesOnly) {
      return collapseSplitRows(compare.splitRows, 3);
    }
    return compare.splitRows.map((row, index) => ({
      type: "row",
      row,
      index,
    }));
  }, [compare.splitRows, effectiveChangesOnly]);

  const unifiedDisplayItems = useMemo<DisplayUnifiedItem[]>(() => {
    if (effectiveChangesOnly) {
      return collapseUnifiedRows(compare.unifiedRows, 3);
    }
    return compare.unifiedRows.map((row, index) => ({
      type: "row",
      row,
      index,
    }));
  }, [compare.unifiedRows, effectiveChangesOnly]);

  const leftMetrics = useMemo(
    () => measureText(settledInputs.left),
    [settledInputs.left],
  );
  const rightMetrics = useMemo(
    () => measureText(settledInputs.right),
    [settledInputs.right],
  );

  const handleLoadSample = useCallback(
    (sample: CompareSamplePair) => {
      const next = { left: sample.left, right: sample.right };
      setInputs(next);
      flush(next);
      setOptions((prev) => ({ ...prev, formatMode: "auto", autoFormat: true }));
      setUserChangesOnly(null);
      setActiveHunk(0);
    },
    [flush],
  );

  const handlePasteSide = useCallback(
    async (side: "left" | "right") => {
      if (typeof navigator === "undefined" || !navigator.clipboard?.readText) {
        showNotice(
          "Clipboard read is unavailable in this browser. Use Cmd/Ctrl+V inside the editor.",
        );
        return;
      }
      try {
        const text = await navigator.clipboard.readText();
        if (side === "left") {
          setLeftInput(text);
        } else {
          setRightInput(text);
        }
      } catch {
        showNotice(
          "Clipboard permission denied. Press Cmd/Ctrl+V directly inside the editor.",
        );
      }
    },
    [setLeftInput, setRightInput, showNotice],
  );

  const handleSwap = useCallback(() => {
    const swapped = { left: rightInput, right: leftInput };
    setInputs(swapped);
    flush(swapped);
  }, [flush, leftInput, rightInput]);

  const handleApplyFormatted = useCallback(() => {
    const fresh = isPending
      ? computeCompareResult(leftInput, rightInput, options)
      : compare;
    const next = { left: fresh.leftFormatted, right: fresh.rightFormatted };
    setInputs(next);
    flush(next);
    showNotice("Applied formatted text to both editors.");
  }, [compare, flush, isPending, leftInput, options, rightInput, showNotice]);

  const handleClear = useCallback(() => {
    const empty = { left: "", right: "" };
    setInputs(empty);
    flush(empty);
    setUserChangesOnly(null);
    setActiveHunk(0);
  }, [flush]);

  const handleCopyDiff = useCallback(async () => {
    const fresh = isPending
      ? computeCompareResult(leftInput, rightInput, options)
      : compare;
    if (isPending) {
      flush();
    }
    if (!fresh.unifiedPatch) {
      return;
    }
    try {
      await navigator.clipboard.writeText(fresh.unifiedPatch);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      showNotice("Unable to copy diff automatically.");
    }
  }, [compare, flush, isPending, leftInput, options, rightInput, showNotice]);

  const scrollToHunk = useCallback(
    (targetIndex: number) => {
      const totalHunks = compare.stats.hunks;
      if (totalHunks === 0) {
        return;
      }
      const wrapped = ((targetIndex % totalHunks) + totalHunks) % totalHunks;
      setActiveHunk(wrapped);

      const container = diffContainerRef.current;
      if (!container) {
        return;
      }
      const rowEl = container.querySelector<HTMLElement>(
        `[data-hunk-start="${wrapped}"]`,
      );
      rowEl?.scrollIntoView({ behavior: "smooth", block: "center" });
    },
    [compare.stats.hunks],
  );

  const firstSplitRowForHunk = useMemo(() => {
    const map = new Map<number, number>();
    splitDisplayItems.forEach((item) => {
      if (
        item.type === "row" &&
        item.row.hunkIndex !== null &&
        !map.has(item.row.hunkIndex)
      ) {
        map.set(item.row.hunkIndex, item.index);
      }
    });
    return map;
  }, [splitDisplayItems]);

  const firstUnifiedRowForHunk = useMemo(() => {
    const map = new Map<number, number>();
    unifiedDisplayItems.forEach((item) => {
      if (
        item.type === "row" &&
        item.row.hunkIndex !== null &&
        !map.has(item.row.hunkIndex)
      ) {
        map.set(item.row.hunkIndex, item.index);
      }
    });
    return map;
  }, [unifiedDisplayItems]);

  const hasInputs = leftInput.length > 0 || rightInput.length > 0;
  const canApplyFormatted =
    compare.leftWasFormatted || compare.rightWasFormatted;
  const formatWarnings = [
    compare.leftFormatNote ? `Original: ${compare.leftFormatNote}` : null,
    compare.rightFormatNote ? `Modified: ${compare.rightFormatNote}` : null,
  ].filter((item): item is string => item !== null);

  return (
    <section
      className="workbench"
      aria-label="String & Code Compare workbench"
    >
      {/* Top Control Toolbar */}
      <div className="workbench-toolbar">
        <div className="toolbar-group" role="group" aria-label="Compare options">
          <label className="control-field">
            <span className="control-label">Format</span>
            <select
              className="select-control"
              value={options.formatMode}
              onChange={(e) =>
                setOptions((prev) => ({
                  ...prev,
                  formatMode: e.target.value as CompareFormatMode,
                }))
              }
            >
              {COMPARE_FORMATS.map((fmt) => (
                <option key={fmt.value} value={fmt.value}>
                  {fmt.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="toggle-chip"
            role="switch"
            aria-checked={options.autoFormat}
            data-checked={options.autoFormat}
            onClick={() =>
              setOptions((prev) => ({ ...prev, autoFormat: !prev.autoFormat }))
            }
            title="Automatically format SQL, JSON, and XML before comparing"
          >
            <span className="toggle-indicator" aria-hidden="true">
              {options.autoFormat ? "✓" : ""}
            </span>
            <span>Auto-format</span>
          </button>

          {compare.effectiveFormat === "json" && (
            <button
              type="button"
              className="toggle-chip"
              role="switch"
              aria-checked={options.sortJsonKeys}
              data-checked={options.sortJsonKeys}
              disabled={!options.autoFormat}
              onClick={() =>
                setOptions((prev) => ({
                  ...prev,
                  sortJsonKeys: !prev.sortJsonKeys,
                }))
              }
              title="Recursively sort JSON keys before diffing so key order changes are ignored"
            >
              <span className="toggle-indicator" aria-hidden="true">
                {options.sortJsonKeys ? "✓" : ""}
              </span>
              <span>Sort keys</span>
            </button>
          )}

          <button
            type="button"
            className="toggle-chip"
            role="switch"
            aria-checked={options.ignoreWhitespace}
            data-checked={options.ignoreWhitespace}
            onClick={() =>
              setOptions((prev) => ({
                ...prev,
                ignoreWhitespace: !prev.ignoreWhitespace,
              }))
            }
          >
            <span className="toggle-indicator" aria-hidden="true">
              {options.ignoreWhitespace ? "✓" : ""}
            </span>
            <span>Ignore whitespace</span>
          </button>

          <button
            type="button"
            className="toggle-chip"
            role="switch"
            aria-checked={options.ignoreCase}
            data-checked={options.ignoreCase}
            onClick={() =>
              setOptions((prev) => ({ ...prev, ignoreCase: !prev.ignoreCase }))
            }
          >
            <span className="toggle-indicator" aria-hidden="true">
              {options.ignoreCase ? "✓" : ""}
            </span>
            <span>Ignore case</span>
          </button>
        </div>

        {/* Action Buttons */}
        <div className="toolbar-group" role="group" aria-label="Compare actions">
          <div className="control-field">
            <span className="control-label">Samples</span>
            <div className="segmented" role="group" aria-label="Load sample">
              {COMPARE_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  className="segmented-btn"
                  onClick={() => handleLoadSample(sample)}
                  title={`Load unformatted ${sample.label} comparison sample`}
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn"
            onClick={handleApplyFormatted}
            disabled={!canApplyFormatted}
            title="Replace raw inputs with auto-formatted versions"
          >
            <SparkleIcon />
            <span>Format Inputs</span>
          </button>

          <button
            type="button"
            className="btn btn-swap"
            onClick={(event) => {
              replayClassAnimation(event.currentTarget, "is-spinning");
              handleSwap();
            }}
            disabled={!hasInputs}
            title="Swap Original and Modified panes"
          >
            <SwapIcon />
            <span>Swap</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleClear}
            disabled={!hasInputs}
            title="Clear both inputs"
          >
            <TrashIcon />
            <span>Clear</span>
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleCopyDiff}
            disabled={!compare.unifiedPatch && !isPending}
            title="Copy unified diff patch to clipboard"
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
            <span>{copied ? "Copied" : "Copy Diff"}</span>
          </button>
        </div>
      </div>

      {/* Large Payload Manual Guardrail Banner */}
      {manualMode && isPending && (
        <div className="large-payload-banner" role="status">
          <span>
            Large comparison ({formatBytes(totalChars)}+) — live auto-diff
            paused to keep editing smooth.
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => flush()}
          >
            Compare Now
          </button>
        </div>
      )}

      {/* Non-blocking format fallback warning */}
      {formatWarnings.length > 0 && (
        <div className="notice-banner compare-warn-banner" role="status">
          <span className="compare-warn-content">
            <AlertIcon />
            <span>{formatWarnings.join(" · ")}</span>
          </span>
        </div>
      )}

      {/* Optional Clipboard / Action Notice */}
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

      {/* Side-by-Side Input Editors (Collapsible) */}
      {!editorsCollapsed && (
        <div className="editor-split compare-inputs-split">
          <div className="editor-pane">
            <div className="pane-header">
              <span className="pane-title">
                <span>Original (Left)</span>
                <span className="pane-lang-tag">{editorLanguage}</span>
              </span>
              <div className="compare-pane-actions">
                <span className="pane-mini-metrics">
                  {leftMetrics.lines} ln · {formatBytes(leftMetrics.bytes)}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost compare-mini-btn"
                  onClick={() => handlePasteSide("left")}
                  title="Paste into Original"
                >
                  <PasteIcon />
                  <span>Paste</span>
                </button>
              </div>
            </div>
            <div className="editor-host compare-editor-host">
              <CodeEditor
                value={leftInput}
                onChange={setLeftInput}
                language={editorLanguage}
                sqlDialect={detectedSqlDialect}
                placeholder="Paste original SQL, JSON, XML, or plain text..."
                ariaLabel="Original text input"
              />
            </div>
          </div>

          <div className="editor-pane">
            <div className="pane-header">
              <span className="pane-title">
                <span>Modified (Right)</span>
                <span className="pane-lang-tag">{editorLanguage}</span>
              </span>
              <div className="compare-pane-actions">
                <span className="pane-mini-metrics">
                  {rightMetrics.lines} ln · {formatBytes(rightMetrics.bytes)}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost compare-mini-btn"
                  onClick={() => handlePasteSide("right")}
                  title="Paste into Modified"
                >
                  <PasteIcon />
                  <span>Paste</span>
                </button>
              </div>
            </div>
            <div className="editor-host compare-editor-host">
              <CodeEditor
                value={rightInput}
                onChange={setRightInput}
                language={editorLanguage}
                sqlDialect={detectedSqlDialect}
                placeholder="Paste modified SQL, JSON, XML, or plain text..."
                ariaLabel="Modified text input"
              />
            </div>
          </div>
        </div>
      )}

      {/* Highlighted Diff Header Bar */}
      <div className="diff-toolbar">
        <div className="toolbar-group">
          <span className="diff-format-badge">{compare.formatLabel}</span>

          {!hasInputs ? (
            <span className="diff-stat-muted">
              Paste two payloads to compare
            </span>
          ) : compare.stats.identical ? (
            <span className="diff-stat-pill diff-stat-identical">
              <CheckIcon />
              <span>Identical · 0 differences</span>
            </span>
          ) : (
            <div className="diff-stats-group" aria-label="Diff summary">
              {compare.stats.additions > 0 && (
                <span className="diff-stat-pill diff-stat-add">
                  +{compare.stats.additions} added
                </span>
              )}
              {compare.stats.deletions > 0 && (
                <span className="diff-stat-pill diff-stat-del">
                  −{compare.stats.deletions} removed
                </span>
              )}
              {compare.stats.modifications > 0 && (
                <span className="diff-stat-pill diff-stat-mod">
                  ~{compare.stats.modifications} modified
                </span>
              )}
              <span className="diff-stat-muted">
                {compare.stats.hunks}{" "}
                {compare.stats.hunks === 1 ? "change" : "changes"}
              </span>
            </div>
          )}
        </div>

        <div className="toolbar-group">
          <div className="segmented" role="group" aria-label="Diff view mode">
            <button
              type="button"
              className="segmented-btn"
              data-active={options.viewMode === "split"}
              onClick={() =>
                setOptions((prev) => ({ ...prev, viewMode: "split" }))
              }
            >
              Side-by-side
            </button>
            <button
              type="button"
              className="segmented-btn"
              data-active={options.viewMode === "unified"}
              onClick={() =>
                setOptions((prev) => ({ ...prev, viewMode: "unified" }))
              }
            >
              Unified
            </button>
          </div>

          <button
            type="button"
            className="toggle-chip"
            role="switch"
            aria-checked={effectiveChangesOnly}
            data-checked={effectiveChangesOnly}
            disabled={compare.stats.identical}
            onClick={() => setUserChangesOnly(!effectiveChangesOnly)}
            title={
              isAutoCollapsed
                ? "Auto-enabled for diffs over 300 lines to keep scrolling smooth — click to show all lines"
                : "Collapse large unchanged blocks and show only changed hunks with context"
            }
          >
            <span className="toggle-indicator" aria-hidden="true">
              {effectiveChangesOnly ? "✓" : ""}
            </span>
            <span>{isAutoCollapsed ? "Changes only (auto)" : "Changes only"}</span>
          </button>

          {compare.stats.hunks > 0 && (
            <div className="diff-nav-group" role="group" aria-label="Navigate changes">
              <button
                type="button"
                className="btn compare-nav-btn"
                onClick={() => scrollToHunk(activeHunk - 1)}
                title="Previous change"
                aria-label="Previous change"
              >
                <ChevronUpIcon />
              </button>
              <span className="diff-nav-counter">
                {Math.min(activeHunk + 1, compare.stats.hunks)}/
                {compare.stats.hunks}
              </span>
              <button
                type="button"
                className="btn compare-nav-btn"
                onClick={() => scrollToHunk(activeHunk + 1)}
                title="Next change"
                aria-label="Next change"
              >
                <ChevronDownIcon />
              </button>
            </div>
          )}

          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setEditorsCollapsed((prev) => !prev)}
          >
            {editorsCollapsed ? "Show Inputs" : "Expand Diff"}
          </button>
        </div>
      </div>

      {/* Highlighted Diff Viewport */}
      <div
        ref={diffContainerRef}
        className={`diff-viewport${editorsCollapsed ? " diff-viewport-expanded" : ""}`}
        role="region"
        aria-label="Highlighted differences"
      >
        {!hasInputs ? (
          <div className="diff-empty-state">
            Paste SQL queries, JSON payloads, XML documents, or plain text into
            Original and Modified above. Unformatted inputs are automatically
            detected and prettified before comparing.
          </div>
        ) : options.viewMode === "split" ? (
          <table className="diff-table diff-table-split">
            <colgroup>
              <col className="diff-col-ln" />
              <col className="diff-col-sign" />
              <col className="diff-col-code" />
              <col className="diff-col-ln" />
              <col className="diff-col-sign" />
              <col className="diff-col-code" />
            </colgroup>
            <tbody>
              {splitDisplayItems.map((item) => {
                if (item.type === "collapsed") {
                  return (
                    <tr key={item.id} className="diff-collapsed-row">
                      <td colSpan={6}>
                        <button
                          type="button"
                          className="diff-expand-btn"
                          onClick={() => setUserChangesOnly(false)}
                        >
                          ⋯ {item.count} unchanged{" "}
                          {item.count === 1 ? "line" : "lines"} hidden — click
                          to show all ⋯
                        </button>
                      </td>
                    </tr>
                  );
                }

                const { row, index } = item;
                const isHunkStart =
                  row.hunkIndex !== null &&
                  firstSplitRowForHunk.get(row.hunkIndex) === index;
                const isActiveHunk =
                  row.hunkIndex !== null && row.hunkIndex === activeHunk;

                const leftCellKind =
                  row.kind === "remove" || row.kind === "modify"
                    ? "del"
                    : row.kind === "add"
                      ? "empty"
                      : "eq";
                const rightCellKind =
                  row.kind === "add" || row.kind === "modify"
                    ? "add"
                    : row.kind === "remove"
                      ? "empty"
                      : "eq";

                return (
                  <tr
                    key={`split-${index}`}
                    className={`diff-row${isActiveHunk ? " diff-row-active" : ""}`}
                    data-hunk-start={isHunkStart ? row.hunkIndex : undefined}
                  >
                    <td className={`diff-ln diff-cell-${leftCellKind}`}>
                      {row.leftLineNumber ?? ""}
                    </td>
                    <td className={`diff-sign diff-cell-${leftCellKind}`}>
                      {leftCellKind === "del" ? "−" : ""}
                    </td>
                    <td className={`diff-code diff-cell-${leftCellKind}`}>
                      {renderSegments(
                        row.leftSegments,
                        row.leftText,
                        "diff-mark-del",
                      )}
                    </td>

                    <td className={`diff-ln diff-ln-right diff-cell-${rightCellKind}`}>
                      {row.rightLineNumber ?? ""}
                    </td>
                    <td className={`diff-sign diff-cell-${rightCellKind}`}>
                      {rightCellKind === "add" ? "+" : ""}
                    </td>
                    <td className={`diff-code diff-cell-${rightCellKind}`}>
                      {renderSegments(
                        row.rightSegments,
                        row.rightText,
                        "diff-mark-add",
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <table className="diff-table diff-table-unified">
            <colgroup>
              <col className="diff-col-ln" />
              <col className="diff-col-ln" />
              <col className="diff-col-sign" />
              <col className="diff-col-code-unified" />
            </colgroup>
            <tbody>
              {unifiedDisplayItems.map((item) => {
                if (item.type === "collapsed") {
                  return (
                    <tr key={item.id} className="diff-collapsed-row">
                      <td colSpan={4}>
                        <button
                          type="button"
                          className="diff-expand-btn"
                          onClick={() => setUserChangesOnly(false)}
                        >
                          ⋯ {item.count} unchanged{" "}
                          {item.count === 1 ? "line" : "lines"} hidden — click
                          to show all ⋯
                        </button>
                      </td>
                    </tr>
                  );
                }

                const { row, index } = item;
                const isHunkStart =
                  row.hunkIndex !== null &&
                  firstUnifiedRowForHunk.get(row.hunkIndex) === index;
                const isActiveHunk =
                  row.hunkIndex !== null && row.hunkIndex === activeHunk;
                const cellKind =
                  row.kind === "add"
                    ? "add"
                    : row.kind === "remove"
                      ? "del"
                      : "eq";

                return (
                  <tr
                    key={`uni-${index}`}
                    className={`diff-row${isActiveHunk ? " diff-row-active" : ""}`}
                    data-hunk-start={isHunkStart ? row.hunkIndex : undefined}
                  >
                    <td className={`diff-ln diff-cell-${cellKind}`}>
                      {row.leftLineNumber ?? ""}
                    </td>
                    <td className={`diff-ln diff-cell-${cellKind}`}>
                      {row.rightLineNumber ?? ""}
                    </td>
                    <td className={`diff-sign diff-cell-${cellKind}`}>
                      {row.kind === "add"
                        ? "+"
                        : row.kind === "remove"
                          ? "−"
                          : ""}
                    </td>
                    <td className={`diff-code diff-cell-${cellKind}`}>
                      {renderSegments(
                        row.segments,
                        row.text,
                        row.kind === "add" ? "diff-mark-add" : "diff-mark-del",
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Live Status Footer */}
      <div className="workbench-footer" aria-live="polite">
        <span
          className="status-pill"
          data-state={isPending ? "pending" : !hasInputs ? "idle" : "ok"}
        >
          <span className="status-dot" aria-hidden="true" />
          <span>
            {isPending
              ? manualMode
                ? "Paused · Click Compare Now"
                : "Updating…"
              : !hasInputs
                ? "Ready"
                : compare.stats.identical
                  ? `${compare.formatLabel} · Identical`
                  : `${compare.formatLabel} · ${compare.stats.hunks} ${compare.stats.hunks === 1 ? "diff hunk" : "diff hunks"}`}
          </span>
        </span>

        <div className="footer-metrics-row">
          <span className="metric-group">
            <span className="metric-label">Original:</span>
            <span className="metric-value">
              {leftMetrics.lines} lines · {leftMetrics.chars} chars ·{" "}
              {formatBytes(leftMetrics.bytes)}
            </span>
          </span>
          <span className="metric-group">
            <span className="metric-label">Modified:</span>
            <span className="metric-value">
              {rightMetrics.lines} lines · {rightMetrics.chars} chars ·{" "}
              {formatBytes(rightMetrics.bytes)}
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
