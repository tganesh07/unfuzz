"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import {
  computeAllHashes,
  DEFAULT_HASH_OPTIONS,
  findMatchingHash,
  HASH_SAMPLE_INPUT,
  type HashDigestEntry,
} from "@/tools/hash";
import { formatBytes, measureText } from "@/tools/metrics";
import { getFormatDebounceMs } from "@/tools/performance";
import type { HashGeneratorOptions, HashOutputEncoding } from "@/tools/types";
import {
  CheckIcon,
  CopyIcon,
  PasteIcon,
  SparkleIcon,
  TrashIcon,
} from "./Icons";

export function HashWorkbench() {
  const [input, setInput] = useState<string>("");
  const [options, setOptions] = useState<HashGeneratorOptions>(
    DEFAULT_HASH_OPTIONS,
  );
  const [expectedHash, setExpectedHash] = useState<string>("");
  const [entries, setEntries] = useState<HashDigestEntry[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const copyTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const delayMs = getFormatDebounceMs(input.length);
  const { debouncedValue: settledInput, isPending, flush } = useDebouncedValue(
    input,
    delayMs,
  );

  useEffect(() => {
    let active = true;
    void computeAllHashes(settledInput, options).then((computed) => {
      if (active) {
        setEntries(computed);
      }
    });
    return () => {
      active = false;
    };
  }, [settledInput, options]);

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

  const metrics = useMemo(() => measureText(settledInput), [settledInput]);
  const matchedEntry = useMemo(
    () => findMatchingHash(entries, expectedHash),
    [entries, expectedHash],
  );

  const handlePaste = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard?.readText) {
      showNotice("Clipboard read unavailable. Press Cmd/Ctrl+V in the editor.");
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      setInput(text);
    } catch {
      showNotice("Clipboard permission denied.");
    }
  }, [showNotice]);

  const handleCopy = useCallback(
    async (entry: HashDigestEntry) => {
      try {
        await navigator.clipboard.writeText(entry.value);
        setCopiedId(entry.id);
        if (copyTimerRef.current !== null) {
          window.clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedId(null);
        }, 1600);
      } catch {
        showNotice("Unable to copy automatically.");
      }
    },
    [showNotice],
  );

  return (
    <section className="workbench" aria-label="Hash & HMAC Generator workbench">
      <div className="workbench-toolbar">
        <div className="toolbar-group" role="group" aria-label="Hash options">
          <div className="control-field">
            <span className="control-label">Format</span>
            <div className="segmented" role="group" aria-label="Digest encoding">
              {(
                [
                  { value: "hex", label: "hex" },
                  { value: "HEX", label: "HEX" },
                  { value: "base64", label: "Base64" },
                ] as ReadonlyArray<{ value: HashOutputEncoding; label: string }>
              ).map((enc) => (
                <button
                  key={enc.value}
                  type="button"
                  className="segmented-btn"
                  data-active={options.encoding === enc.value}
                  onClick={() =>
                    setOptions((prev) => ({ ...prev, encoding: enc.value }))
                  }
                >
                  {enc.label}
                </button>
              ))}
            </div>
          </div>

          <label className="control-field">
            <span className="control-label">HMAC Key</span>
            <input
              type="text"
              className="inline-text-input"
              value={options.hmacSecret}
              onChange={(e) =>
                setOptions((prev) => ({ ...prev, hmacSecret: e.target.value }))
              }
              placeholder="Optional secret for HMAC..."
              spellCheck={false}
            />
          </label>
        </div>

        <div className="toolbar-group" role="group" aria-label="Hash actions">
          <button
            type="button"
            className="btn"
            onClick={() => {
              setInput(HASH_SAMPLE_INPUT);
              flush(HASH_SAMPLE_INPUT);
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
            className="btn btn-ghost"
            onClick={() => {
              setInput("");
              flush("");
              setExpectedHash("");
            }}
            disabled={input.length === 0 && expectedHash.length === 0}
          >
            <TrashIcon />
            <span>Clear</span>
          </button>
        </div>
      </div>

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

      {/* Input Area */}
      <div className="jwt-input-section">
        <div className="pane-header">
          <span className="pane-title">
            <span>Input Text / Payload</span>
            <span className="pane-lang-tag">UTF-8</span>
          </span>
          <span className="pane-mini-metrics">
            {metrics.chars} ch · {formatBytes(metrics.bytes)}
          </span>
        </div>
        <textarea
          className="jwt-token-textarea"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Hello, Unfuzz!"
          aria-label="Text to hash"
          spellCheck={false}
          rows={4}
        />
      </div>

      {/* Digests Grid */}
      {settledInput.length === 0 ? (
        <div className="workbench-empty-state">
          Enter text above to compute SHA-256, SHA-512, MD5, and HMAC digests.
        </div>
      ) : (
        <div className="hash-results-list motion-reveal">
          {entries.map((entry) => {
            const isMatched = matchedEntry?.id === entry.id;
            return (
              <div
                key={entry.id}
                className={`hash-row${isMatched ? " hash-row-matched" : ""}`}
              >
                <div className="hash-row-meta">
                  <span className="hash-alg-label">{entry.label}</span>
                  <span className="pane-lang-tag">{entry.bits}-bit</span>
                  {entry.isHmac && (
                    <span className="jwt-status-badge jwt-status-valid">HMAC</span>
                  )}
                  {entry.note && (
                    <span className="hash-note-text">{entry.note}</span>
                  )}
                </div>
                <div className="hash-row-value-wrap">
                  <code className="hash-digest-value">{entry.value}</code>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => handleCopy(entry)}
                    title={`Copy ${entry.label} digest`}
                  >
                    {copiedId === entry.id ? <CheckIcon /> : <CopyIcon />}
                    <span>{copiedId === entry.id ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Expected Hash Verifier */}
      <div className="hash-verify-bar">
        <label className="control-field hash-verify-field">
          <span className="control-label">Verify</span>
          <input
            type="text"
            className="regex-replace-input"
            value={expectedHash}
            onChange={(e) => setExpectedHash(e.target.value)}
            placeholder="Paste an expected checksum or webhook signature to compare..."
            spellCheck={false}
          />
        </label>
        {expectedHash.trim().length > 0 && (
          <span
            className={`jwt-status-badge ${matchedEntry ? "jwt-status-valid" : "jwt-status-expired"}`}
          >
            {matchedEntry ? `Matches ${matchedEntry.label}` : "No match"}
          </span>
        )}
      </div>

      {/* Status Footer */}
      <div className="workbench-footer" aria-live="polite">
        <span className="status-pill" data-state={isPending ? "pending" : "ok"}>
          <span className="status-dot" aria-hidden="true" />
          <span>
            {isPending
              ? "Updating…"
              : `${entries.length} digests computed via Web Crypto`}
          </span>
        </span>
        <div className="footer-metrics-row">
          <span className="metric-group">
            <span className="metric-label">Input:</span>
            <span className="metric-value">
              {metrics.chars} chars · {formatBytes(metrics.bytes)}
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
