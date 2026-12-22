"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_TIMESTAMP_OPTIONS,
  parseTimestampInput,
  TIMESTAMP_SAMPLE_INPUT,
} from "@/tools/timestamp";
import type { TimestampOptions, TimestampUnitMode } from "@/tools/types";
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  PasteIcon,
  SparkleIcon,
  TrashIcon,
} from "./Icons";

const INITIAL_REFERENCE_MS = 1_767_225_600_000;

const UNIT_OPTIONS: ReadonlyArray<{ value: TimestampUnitMode; label: string }> = [
  { value: "auto", label: "Auto" },
  { value: "s", label: "Seconds" },
  { value: "ms", label: "Millis" },
  { value: "us", label: "Micros" },
  { value: "ns", label: "Nanos" },
];

export function TimestampWorkbench() {
  const [input, setInput] = useState<string>("");
  const [options, setOptions] = useState<TimestampOptions>(
    DEFAULT_TIMESTAMP_OPTIONS,
  );
  const [nowMs, setNowMs] = useState<number>(INITIAL_REFERENCE_MS);
  const [clockReady, setClockReady] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pasteHint, setPasteHint] = useState<string | null>(null);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      setNowMs(Date.now());
      setClockReady(true);
    }, 0);
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, []);

  const parsed = useMemo(
    () => parseTimestampInput(input, options, nowMs),
    [input, options, nowMs],
  );

  const handleCopy = useCallback(async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1600);
    } catch {
      // Ignore clipboard permission denials
    }
  }, []);

  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setInput(text.trim());
        setPasteHint(null);
      }
    } catch {
      setPasteHint("Clipboard blocked — paste directly with ⌘V / Ctrl+V.");
      setTimeout(() => setPasteHint(null), 3200);
    }
  }, []);

  const handleUseNow = useCallback(() => {
    const currentSec = Math.floor(Date.now() / 1000);
    setOptions((prev) => ({ ...prev, unitMode: "auto" }));
    setInput(String(currentSec));
  }, []);

  const handleShift = useCallback(
    (deltaMs: number) => {
      const baseMs = parsed.ok ? parsed.epochMs : Date.now();
      const shiftedMs = baseMs + deltaMs;
      setOptions((prev) => ({ ...prev, unitMode: "auto" }));
      setInput(String(Math.floor(shiftedMs / 1000)));
    },
    [parsed],
  );

  const liveEpochSec = Math.floor(nowMs / 1000);

  return (
    <section className="workbench" aria-label="Timestamp & Timezone Converter">
      <div className="workbench-toolbar">
        <div className="toolbar-controls">
          <div className="control-group">
            <span className="control-label">Numeric Unit</span>
            <div className="segmented" role="group" aria-label="Epoch unit">
              {UNIT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="segmented-btn"
                  data-active={options.unitMode === opt.value}
                  onClick={() =>
                    setOptions((prev) => ({ ...prev, unitMode: opt.value }))
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="checkbox-pill">
            <input
              type="checkbox"
              checked={options.assumeUtcForNaive}
              onChange={(e) =>
                setOptions((prev) => ({
                  ...prev,
                  assumeUtcForNaive: e.target.checked,
                }))
              }
            />
            <span>Assume UTC for naive dates</span>
          </label>
        </div>

        <div className="toolbar-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleUseNow}
          >
            Now
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => handleShift(-3_600_000)}
          >
            -1h
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => handleShift(3_600_000)}
          >
            +1h
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => handleShift(86_400_000)}
          >
            +24h
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setOptions(DEFAULT_TIMESTAMP_OPTIONS);
              setInput(TIMESTAMP_SAMPLE_INPUT);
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
            className="btn"
            onClick={() => setInput("")}
            disabled={!input}
          >
            <TrashIcon />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Input & Live Clock Strip */}
      <div className="ts-input-panel">
        <div className="ts-input-row">
          <label className="control-label" htmlFor="ts-main-input">
            Epoch or Date
          </label>
          <input
            id="ts-main-input"
            type="text"
            className="ts-main-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="1768487400 or 2026-01-15T14:30:00Z"
            spellCheck={false}
          />
          {parsed.ok ? (
            <span className="pane-badge">{parsed.detectedFormat}</span>
          ) : null}
        </div>

        <div className="ts-live-strip">
          <span className="ts-live-dot" aria-hidden="true" />
          <span className="ts-live-label">Current Unix Epoch:</span>
          <code className="ts-live-val">
            {clockReady ? liveEpochSec : "—"}
          </code>
          <button
            type="button"
            className="btn"
            disabled={!clockReady}
            onClick={() => handleCopy("live-sec", String(liveEpochSec))}
          >
            {copiedKey === "live-sec" ? <CheckIcon /> : <CopyIcon />}
            <span>{copiedKey === "live-sec" ? "Copied" : "Copy Now"}</span>
          </button>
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

      {input.trim().length === 0 ? (
        <div className="workbench-empty-state">
          Enter a Unix timestamp or date string above, or click <strong>Now</strong> to convert the current time.
        </div>
      ) : !parsed.ok ? (
        <div className="error-banner" role="alert">
          <AlertIcon />
          <div className="error-banner-body">
            <span className="error-banner-title">Parse Error</span>
            <span className="error-banner-msg">{parsed.error}</span>
          </div>
        </div>
      ) : (
        <div className="ts-results-grid motion-reveal">
          {/* Standard Formats */}
          <div className="ts-panel">
            <div className="pane-header">
              <div className="pane-title-group">
                <span className="pane-title">Standard Formats</span>
                <span className="pane-badge">{parsed.relative}</span>
              </div>
              <span className="pane-metrics">
                Day {parsed.dayOfYear} · ISO W{String(parsed.isoWeek).padStart(2, "0")}
              </span>
            </div>
            <div className="ts-format-list">
              {[
                { key: "iso", label: "ISO 8601 (UTC)", value: parsed.isoUtc },
                {
                  key: "sec",
                  label: "Unix Seconds",
                  value: String(parsed.epochSeconds),
                },
                {
                  key: "ms",
                  label: "Unix Milliseconds",
                  value: String(parsed.epochMs),
                },
                {
                  key: "us",
                  label: "Unix Microseconds",
                  value: parsed.epochMicroseconds,
                },
                {
                  key: "ns",
                  label: "Unix Nanoseconds",
                  value: parsed.epochNanoseconds,
                },
                { key: "sql", label: "SQL Datetime (UTC)", value: parsed.sqlUtc },
                {
                  key: "rfc",
                  label: "RFC 2822 / HTTP",
                  value: parsed.rfc2822Utc,
                },
                { key: "date", label: "ISO Date (UTC)", value: parsed.dateOnlyUtc },
              ].map((item) => (
                <div key={item.key} className="ts-format-row">
                  <span className="ts-format-label">{item.label}</span>
                  <code className="ts-format-val">{item.value}</code>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => handleCopy(item.key, item.value)}
                  >
                    {copiedKey === item.key ? <CheckIcon /> : <CopyIcon />}
                    <span>{copiedKey === item.key ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* World Timezones */}
          <div className="ts-panel">
            <div className="pane-header">
              <div className="pane-title-group">
                <span className="pane-title">World Timezones</span>
                <span className="pane-badge">
                  {parsed.timezones.length} Zones
                </span>
              </div>
            </div>
            <div className="ts-tz-list">
              {parsed.timezones.map((tz) => (
                <div
                  key={tz.id}
                  className={`ts-tz-row${tz.isLocal ? " ts-tz-row-local" : ""}`}
                >
                  <div className="ts-tz-meta">
                    <span className="ts-tz-name">{tz.label}</span>
                    <span className="pane-badge">{tz.offsetLabel}</span>
                  </div>
                  <div className="ts-tz-value-wrap">
                    <code className="ts-tz-val">{tz.formatted}</code>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleCopy(`tz-${tz.id}`, tz.formatted)}
                    >
                      {copiedKey === `tz-${tz.id}` ? (
                        <CheckIcon />
                      ) : (
                        <CopyIcon />
                      )}
                      <span>
                        {copiedKey === `tz-${tz.id}` ? "Copied" : "Copy"}
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="workbench-footer">
        <span
          className="status-indicator"
          data-state={
            input.trim().length === 0 ? "idle" : parsed.ok ? "ok" : "error"
          }
        >
          <span className="status-dot" />
          <span>
            {input.trim().length === 0
              ? "Ready"
              : parsed.ok
                ? `Converted (${parsed.detectedFormat})`
                : "Invalid timestamp or date string"}
          </span>
        </span>
        <span>All conversions use native browser Intl &amp; Date APIs</span>
      </div>
    </section>
  );
}
