"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CRON_PRESETS,
  CRON_SAMPLE_INPUT,
  DEFAULT_CRON_OPTIONS,
  parseCronExpression,
} from "@/tools/cron";
import type { CronParserOptions, CronTimezoneMode } from "@/tools/types";
import { AlertIcon, CheckIcon, CopyIcon, SparkleIcon, TrashIcon } from "./Icons";

const INITIAL_ANCHOR_MS = 1_767_225_600_000;

export function CronWorkbench() {
  const [expression, setExpression] = useState<string>("");
  const [options, setOptions] = useState<CronParserOptions>(DEFAULT_CRON_OPTIONS);
  const [nowMs, setNowMs] = useState<number>(INITIAL_ANCHOR_MS);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      setNowMs(Date.now());
    }, 0);
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, []);

  const result = useMemo(
    () => parseCronExpression(expression, options, nowMs),
    [expression, options, nowMs],
  );

  const handleCopy = useCallback(async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1600);
    } catch {
      // Ignore clipboard failures
    }
  }, []);

  const setTimezone = (timezone: CronTimezoneMode) =>
    setOptions((prev) => ({ ...prev, timezone }));

  return (
    <section className="workbench" aria-label="Cron Expression Explainer">
      <div className="workbench-toolbar">
        <div className="toolbar-controls">
          <div className="control-group">
            <span className="control-label">Schedule TZ</span>
            <div className="segmented" role="group" aria-label="Schedule timezone">
              <button
                type="button"
                className="segmented-btn"
                data-active={options.timezone === "utc"}
                onClick={() => setTimezone("utc")}
              >
                UTC
              </button>
              <button
                type="button"
                className="segmented-btn"
                data-active={options.timezone === "local"}
                onClick={() => setTimezone("local")}
              >
                Local
              </button>
            </div>
          </div>

          <div className="control-group">
            <span className="control-label">Next Runs</span>
            <div className="segmented" role="group" aria-label="Upcoming runs count">
              {[5, 10, 20].map((count) => (
                <button
                  key={count}
                  type="button"
                  className="segmented-btn"
                  data-active={options.runCount === count}
                  onClick={() =>
                    setOptions((prev) => ({ ...prev, runCount: count }))
                  }
                >
                  {count}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="toolbar-actions">
          <button
            type="button"
            className="btn"
            onClick={() => setExpression(CRON_SAMPLE_INPUT)}
          >
            <SparkleIcon />
            <span>Sample</span>
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setExpression("")}
            disabled={!expression}
          >
            <TrashIcon />
            <span>Clear</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!result.ok}
            onClick={() =>
              result.ok && handleCopy("expr", result.normalized)
            }
          >
            {copiedKey === "expr" ? <CheckIcon /> : <CopyIcon />}
            <span>{copiedKey === "expr" ? "Copied" : "Copy Cron"}</span>
          </button>
        </div>
      </div>

      {/* Cron Input + Presets */}
      <div className="cron-input-panel">
        <div className="cron-input-row">
          <label className="control-label" htmlFor="cron-expr-input">
            Expression
          </label>
          <input
            id="cron-expr-input"
            type="text"
            className="cron-expr-input"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            placeholder="30 9 * * 1-5"
            spellCheck={false}
          />
          {result.ok && result.macroExpandedFrom ? (
            <span className="pane-badge">→ {result.normalized}</span>
          ) : null}
        </div>

        <div className="cron-presets-row">
          <span className="control-label">Presets</span>
          {CRON_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="btn"
              onClick={() => setExpression(preset.expression)}
            >
              <span>{preset.label}</span>
            </button>
          ))}
        </div>
      </div>

      {expression.trim().length === 0 ? (
        <div className="workbench-empty-state">
          Enter a 5-field cron expression above or choose a preset to preview upcoming runs.
        </div>
      ) : !result.ok ? (
        <div className="error-banner" role="alert">
          <AlertIcon />
          <div className="error-banner-body">
            <span className="error-banner-title">Cron Syntax Error</span>
            <span className="error-banner-msg">{result.error}</span>
          </div>
        </div>
      ) : (
        <>
          {/* Human-Readable Summary Hero */}
          <div className="cron-summary-banner motion-reveal">
            <span className="cron-summary-kicker">Plain-English Schedule</span>
            <p className="cron-summary-text">{result.summary}</p>
          </div>

          <div className="cron-grid">
            {/* 5-Field Breakdown */}
            <div className="cron-panel">
              <div className="pane-header">
                <div className="pane-title-group">
                  <span className="pane-title">Field Breakdown</span>
                  <span className="pane-badge">5-Field POSIX</span>
                </div>
              </div>
              <div className="cron-fields-list">
                {result.fields.map((field) => (
                  <div key={field.key} className="cron-field-card">
                    <div className="cron-field-top">
                      <span className="cron-field-label">{field.label}</span>
                      <code className="cron-field-token">{field.token}</code>
                      <span className="cron-field-range">{field.range}</span>
                    </div>
                    <p className="cron-field-meaning">{field.meaning}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Next Scheduled Runs */}
            <div className="cron-panel">
              <div className="pane-header">
                <div className="pane-title-group">
                  <span className="pane-title">Next Scheduled Runs</span>
                  <span className="pane-badge">
                    {options.timezone.toUpperCase()}
                  </span>
                </div>
                <span className="pane-metrics">
                  {result.nextRuns.length} upcoming
                </span>
              </div>
              <div className="cron-runs-list motion-reveal">
                {result.nextRuns.length === 0 ? (
                  <p className="regex-muted-msg">
                    No matching runs found within the next 4 years (check impossible calendar dates like Feb 31).
                  </p>
                ) : (
                  result.nextRuns.map((run) => (
                    <div key={run.index} className="cron-run-row">
                      <span className="cron-run-idx">#{run.index}</span>
                      <code className="cron-run-date">{run.formatted}</code>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => handleCopy(`run-${run.index}`, run.isoUtc)}
                        title={`Copy ISO UTC: ${run.isoUtc}`}
                      >
                        {copiedKey === `run-${run.index}` ? (
                          <CheckIcon />
                        ) : (
                          <CopyIcon />
                        )}
                        <span>
                          {copiedKey === `run-${run.index}` ? "Copied" : "ISO"}
                        </span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}

      <div className="workbench-footer">
        <span
          className="status-indicator"
          data-state={
            expression.trim().length === 0
              ? "idle"
              : result.ok
                ? "ok"
                : "error"
          }
        >
          <span className="status-dot" />
          <span>
            {expression.trim().length === 0
              ? "Ready"
              : result.ok
                ? `Valid cron expression (${result.normalized})`
                : "Invalid cron expression"}
          </span>
        </span>
        <span>Supports 5-field POSIX cron, JAN–DEC, SUN–SAT &amp; @macros</span>
      </div>
    </section>
  );
}
