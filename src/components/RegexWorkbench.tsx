"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatBytes, measureText } from "@/tools/metrics";
import { getFormatDebounceMs } from "@/tools/performance";
import {
  DEFAULT_REGEX_OPTIONS,
  REGEX_FLAGS,
  REGEX_PRESETS,
  REGEX_SAMPLE_INPUT,
  runRegexTest,
  type RegexPreset,
} from "@/tools/regex";
import type { RegexTesterOptions } from "@/tools/types";
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  PasteIcon,
  TrashIcon,
} from "./Icons";

export function RegexWorkbench() {
  const [text, setText] = useState<string>(REGEX_SAMPLE_INPUT);
  const [options, setOptions] = useState<RegexTesterOptions>(
    DEFAULT_REGEX_OPTIONS,
  );
  const [showReplace, setShowReplace] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState<"matches" | "replaced" | null>(
    null,
  );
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

  const delayMs = getFormatDebounceMs(text.length);
  const {
    debouncedValue: settledText,
    isPending,
    flush,
  } = useDebouncedValue(text, delayMs);

  const result = useMemo(
    () => runRegexTest(settledText, options),
    [settledText, options],
  );

  const metrics = useMemo(() => measureText(settledText), [settledText]);

  const toggleFlag = useCallback((flag: string) => {
    setOptions((prev) => {
      const has = prev.flags.includes(flag);
      return {
        ...prev,
        flags: has ? prev.flags.replace(flag, "") : `${prev.flags}${flag}`,
      };
    });
  }, []);

  const applyPreset = useCallback(
    (preset: RegexPreset) => {
      setOptions({
        pattern: preset.pattern,
        flags: preset.flags,
        replacement: preset.replacement,
      });
      setText(preset.sampleText);
      flush(preset.sampleText);
    },
    [flush],
  );

  const handlePaste = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard?.readText) {
      showNotice("Clipboard read unavailable. Press Cmd/Ctrl+V in the editor.");
      return;
    }
    try {
      const pasted = await navigator.clipboard.readText();
      setText(pasted);
    } catch {
      showNotice("Clipboard permission denied. Press Cmd/Ctrl+V directly.");
    }
  }, [showNotice]);

  const handleClear = useCallback(() => {
    setText("");
    flush("");
  }, [flush]);

  const handleCopy = useCallback(
    async (target: "matches" | "replaced") => {
      const fresh = isPending ? runRegexTest(text, options) : result;
      if (isPending) {
        flush();
      }
      if (!fresh.ok) {
        return;
      }
      const payload =
        target === "matches"
          ? fresh.matches.map((m) => m.text).join("\n")
          : fresh.replaced;
      if (!payload) {
        return;
      }
      try {
        await navigator.clipboard.writeText(payload);
        setCopiedTarget(target);
        if (copyTimerRef.current !== null) {
          window.clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedTarget(null);
        }, 1800);
      } catch {
        showNotice("Unable to copy automatically.");
      }
    },
    [flush, isPending, options, result, showNotice, text],
  );

  const matchCount = result.ok ? result.matches.length : 0;

  return (
    <section className="workbench" aria-label="Regex Tester workbench">
      {/* Pattern & Flags Bar */}
      <div className="regex-pattern-bar">
        <div className="regex-input-shell">
          <span className="regex-slash" aria-hidden="true">
            /
          </span>
          <input
            type="text"
            className="regex-pattern-input"
            value={options.pattern}
            onChange={(e) =>
              setOptions((prev) => ({ ...prev, pattern: e.target.value }))
            }
            placeholder="Enter regular expression pattern..."
            aria-label="Regular expression pattern"
            spellCheck={false}
          />
          <span className="regex-slash" aria-hidden="true">
            /
          </span>
          <div className="regex-flags-row" role="group" aria-label="Regex flags">
            {REGEX_FLAGS.map((f) => {
              const active = options.flags.includes(f.flag);
              return (
                <button
                  key={f.flag}
                  type="button"
                  className="regex-flag-btn"
                  data-active={active}
                  onClick={() => toggleFlag(f.flag)}
                  title={f.title}
                  aria-pressed={active}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="workbench-toolbar">
        <div className="toolbar-group" role="group" aria-label="Regex presets">
          <span className="control-label">Presets</span>
          <div className="segmented">
            {REGEX_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="segmented-btn"
                onClick={() => applyPreset(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="toggle-chip"
            role="switch"
            aria-checked={showReplace}
            data-checked={showReplace}
            onClick={() => setShowReplace((prev) => !prev)}
          >
            <span className="toggle-indicator" aria-hidden="true">
              {showReplace ? "✓" : ""}
            </span>
            <span>Replace</span>
          </button>
        </div>

        <div className="toolbar-group" role="group" aria-label="Regex actions">
          <button type="button" className="btn" onClick={handlePaste}>
            <PasteIcon />
            <span>Paste</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleClear}
            disabled={text.length === 0}
          >
            <TrashIcon />
            <span>Clear</span>
          </button>

          {showReplace && (
            <button
              type="button"
              className="btn"
              onClick={() => handleCopy("replaced")}
              disabled={!result.ok || text.length === 0}
            >
              {copiedTarget === "replaced" ? <CheckIcon /> : <CopyIcon />}
              <span>
                {copiedTarget === "replaced" ? "Copied" : "Copy Replaced"}
              </span>
            </button>
          )}

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleCopy("matches")}
            disabled={!result.ok || matchCount === 0}
          >
            {copiedTarget === "matches" ? <CheckIcon /> : <CopyIcon />}
            <span>
              {copiedTarget === "matches" ? "Copied" : "Copy Matches"}
            </span>
          </button>
        </div>
      </div>

      {/* Optional Replace Input */}
      {showReplace && (
        <div className="regex-replace-bar">
          <label className="control-field regex-replace-field">
            <span className="control-label">Replace</span>
            <input
              type="text"
              className="regex-replace-input"
              value={options.replacement}
              onChange={(e) =>
                setOptions((prev) => ({ ...prev, replacement: e.target.value }))
              }
              placeholder="Replacement string (supports $1, $<name>, $&)..."
              spellCheck={false}
            />
          </label>
        </div>
      )}

      {/* Error / Notice */}
      {!result.ok && (
        <div className="error-banner" role="alert">
          <AlertIcon />
          <div className="error-banner-body">
            <span className="error-banner-title">Invalid Regex</span>
            <span className="error-message">{result.error.message}</span>
          </div>
        </div>
      )}

      {notice && (
        <div className="notice-banner" role="status">
          <span>{notice}</span>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setNotice(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Side-by-Side Test Input & Highlighted Output */}
      <div className="editor-split">
        <div className="editor-pane">
          <div className="pane-header">
            <span className="pane-title">
              <span>Test String</span>
              <span className="pane-lang-tag">input</span>
            </span>
            <span className="pane-mini-metrics">
              {metrics.lines} ln · {metrics.chars} ch
            </span>
          </div>
          <div className="editor-host regex-pane-host">
            <textarea
              className="regex-textarea"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste logs, text, or code to test against your pattern..."
              aria-label="Test string"
              spellCheck={false}
            />
          </div>
        </div>

        <div className="editor-pane">
          <div className="pane-header">
            <span className="pane-title">
              <span>{showReplace ? "Replacement Preview" : "Match Highlights"}</span>
              <span className="pane-lang-tag">
                {result.ok
                  ? `${matchCount} ${matchCount === 1 ? "match" : "matches"}${result.truncated ? " (capped)" : ""}`
                  : "error"}
              </span>
            </span>
          </div>
          <div className="editor-host regex-pane-host">
            <pre className="regex-highlight-preview">
              {!result.ok ? (
                <span className="regex-muted-msg">Fix regex error above…</span>
              ) : showReplace ? (
                result.replaced || (
                  <span className="regex-muted-msg">Empty result</span>
                )
              ) : result.segments.length === 0 ? (
                <span className="regex-muted-msg">
                  Highlighted matches will appear here…
                </span>
              ) : (
                result.segments.map((seg, idx) =>
                  seg.isMatch ? (
                    <mark
                      key={idx}
                      className={
                        seg.matchIndex !== null && seg.matchIndex % 2 === 1
                          ? "regex-mark-alt"
                          : "regex-mark"
                      }
                      title={`Match #${(seg.matchIndex ?? 0) + 1}`}
                    >
                      {seg.text}
                    </mark>
                  ) : (
                    <span key={idx}>{seg.text}</span>
                  ),
                )
              )}
            </pre>
          </div>
        </div>
      </div>

      {/* Capture Groups & Match Breakdown */}
      {result.ok && result.matches.length > 0 && (
        <div className="jwt-inspector">
          <div className="jwt-inspector-header">
            <span className="pane-title">
              <span>Matches &amp; Capture Groups</span>
              <span className="pane-lang-tag">
                showing {Math.min(result.matches.length, 50)} of{" "}
                {result.matches.length}
              </span>
            </span>
          </div>
          <div className="regex-matches-list">
            {result.matches.slice(0, 50).map((m) => {
              const namedEntries = Object.entries(m.namedGroups);
              return (
                <div key={m.matchIndex} className="regex-match-card">
                  <div className="regex-match-head">
                    <span className="regex-match-idx">
                      Match #{m.matchIndex + 1}
                    </span>
                    <span className="regex-match-pos">
                      index {m.index}–{m.end} ({m.end - m.index} ch)
                    </span>
                  </div>
                  <code className="regex-match-val">{m.text || "(empty)"}</code>
                  {(m.groups.length > 0 || namedEntries.length > 0) && (
                    <div className="regex-groups-row">
                      {namedEntries.length > 0
                        ? namedEntries.map(([name, val]) => (
                            <span key={name} className="regex-group-chip">
                              <span className="regex-group-key">{name}:</span>{" "}
                              <span>{val ?? "undefined"}</span>
                            </span>
                          ))
                        : m.groups.map((val, gi) => (
                            <span key={gi} className="regex-group-chip">
                              <span className="regex-group-key">${gi + 1}:</span>{" "}
                              <span>{val ?? "undefined"}</span>
                            </span>
                          ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="workbench-footer" aria-live="polite">
        <span
          className="status-pill"
          data-state={
            isPending
              ? "pending"
              : !result.ok
                ? "error"
                : matchCount > 0
                  ? "ok"
                  : "idle"
          }
        >
          <span className="status-dot" aria-hidden="true" />
          <span>
            {isPending
              ? "Updating…"
              : !result.ok
                ? "Invalid Pattern"
                : `${matchCount} ${matchCount === 1 ? "match" : "matches"}`}
          </span>
        </span>
        <div className="footer-metrics-row">
          <span className="metric-group">
            <span className="metric-label">Input:</span>
            <span className="metric-value">
              {metrics.lines} lines · {metrics.chars} chars ·{" "}
              {formatBytes(metrics.bytes)}
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
