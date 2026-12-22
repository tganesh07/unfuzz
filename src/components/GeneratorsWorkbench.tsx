"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_GENERATORS_OPTIONS,
  estimateEntropyBits,
  generateBatch,
  GENERATOR_MODES,
} from "@/tools/generators";
import type { GeneratorMode, GeneratorsOptions } from "@/tools/types";
import { CheckIcon, CopyIcon, SparkleIcon } from "./Icons";
import { replayClassAnimation } from "./motion";

const COUNT_CHOICES = [1, 5, 10, 25, 50] as const;
const SECRET_BYTE_CHOICES = [16, 24, 32, 48, 64] as const;

export function GeneratorsWorkbench() {
  const [options, setOptions] = useState<GeneratorsOptions>(
    DEFAULT_GENERATORS_OPTIONS,
  );
  const [items, setItems] = useState<string[]>([]);
  const [seed, setSeed] = useState<number>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setItems(generateBatch(options));
    }, 0);
    return () => clearTimeout(timer);
  }, [options, seed]);

  const entropy = useMemo(() => estimateEntropyBits(options), [options]);

  const activeSpec = useMemo(
    () =>
      GENERATOR_MODES.find((m) => m.id === options.mode) ?? GENERATOR_MODES[0],
    [options.mode],
  );

  const handleCopy = useCallback(async (key: string, text: string) => {
    if (!text) return;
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

  const setMode = (mode: GeneratorMode) =>
    setOptions((prev) => ({ ...prev, mode }));

  const isUuidMode = options.mode === "uuid-v4" || options.mode === "uuid-v7";
  const isSecretMode =
    options.mode === "api-key" || options.mode === "hex-secret";

  return (
    <section className="workbench" aria-label="UUID & Secret Generator">
      <div className="workbench-toolbar">
        <div className="toolbar-controls">
          <div className="control-group">
            <span className="control-label">Type</span>
            <div className="segmented" role="group" aria-label="Generator type">
              {GENERATOR_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="segmented-btn"
                  data-active={options.mode === m.id}
                  onClick={() => setMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <span className="control-label">Count</span>
            <div className="segmented" role="group" aria-label="Batch count">
              {COUNT_CHOICES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="segmented-btn"
                  data-active={options.count === c}
                  onClick={() => setOptions((prev) => ({ ...prev, count: c }))}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="toolbar-actions">
          <button
            type="button"
            className="btn btn-regenerate"
            onClick={(event) => {
              replayClassAnimation(event.currentTarget, "is-spinning");
              setSeed((n) => n + 1);
            }}
          >
            <SparkleIcon />
            <span>Regenerate</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={items.length === 0}
            onClick={() => handleCopy("all", items.join("\n"))}
          >
            {copiedKey === "all" ? <CheckIcon /> : <CopyIcon />}
            <span>{copiedKey === "all" ? "Copied All" : "Copy All"}</span>
          </button>
        </div>
      </div>

      {/* Mode-Specific Options Bar */}
      <div className="gen-options-bar">
        {isUuidMode ? (
          <>
            <label className="checkbox-pill">
              <input
                type="checkbox"
                checked={options.hyphens}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, hyphens: e.target.checked }))
                }
              />
              <span>Include hyphens</span>
            </label>
            <label className="checkbox-pill">
              <input
                type="checkbox"
                checked={options.uppercase}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    uppercase: e.target.checked,
                  }))
                }
              />
              <span>UPPERCASE</span>
            </label>
          </>
        ) : null}

        {isSecretMode ? (
          <>
            <div className="control-group">
              <span className="control-label">Bytes</span>
              <div className="segmented" role="group" aria-label="Secret bytes">
                {SECRET_BYTE_CHOICES.map((b) => (
                  <button
                    key={b}
                    type="button"
                    className="segmented-btn"
                    data-active={options.secretBytes === b}
                    onClick={() =>
                      setOptions((prev) => ({ ...prev, secretBytes: b }))
                    }
                  >
                    {b}B
                  </button>
                ))}
              </div>
            </div>

            {options.mode === "api-key" ? (
              <div className="control-group">
                <label className="control-label" htmlFor="gen-prefix-input">
                  Prefix
                </label>
                <input
                  id="gen-prefix-input"
                  type="text"
                  className="inline-text-input gen-prefix-input"
                  value={options.apiKeyPrefix}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      apiKeyPrefix: e.target.value,
                    }))
                  }
                  placeholder="e.g. sk_live_"
                  spellCheck={false}
                />
              </div>
            ) : (
              <label className="checkbox-pill">
                <input
                  type="checkbox"
                  checked={options.uppercase}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      uppercase: e.target.checked,
                    }))
                  }
                />
                <span>UPPERCASE</span>
              </label>
            )}
          </>
        ) : null}

        {options.mode === "password" ? (
          <>
            <div className="control-group">
              <label className="control-label" htmlFor="gen-pw-length">
                Length ({options.passwordLength})
              </label>
              <input
                id="gen-pw-length"
                type="range"
                min={8}
                max={64}
                value={options.passwordLength}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    passwordLength: Number(e.target.value),
                  }))
                }
                className="gen-range"
              />
            </div>
            <label className="checkbox-pill">
              <input
                type="checkbox"
                checked={options.includeUpper}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    includeUpper: e.target.checked,
                  }))
                }
              />
              <span>A–Z</span>
            </label>
            <label className="checkbox-pill">
              <input
                type="checkbox"
                checked={options.includeLower}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    includeLower: e.target.checked,
                  }))
                }
              />
              <span>a–z</span>
            </label>
            <label className="checkbox-pill">
              <input
                type="checkbox"
                checked={options.includeDigits}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    includeDigits: e.target.checked,
                  }))
                }
              />
              <span>0–9</span>
            </label>
            <label className="checkbox-pill">
              <input
                type="checkbox"
                checked={options.includeSymbols}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    includeSymbols: e.target.checked,
                  }))
                }
              />
              <span>!@#</span>
            </label>
            <label className="checkbox-pill">
              <input
                type="checkbox"
                checked={options.excludeAmbiguous}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    excludeAmbiguous: e.target.checked,
                  }))
                }
              />
              <span>No 0O1lI</span>
            </label>
          </>
        ) : null}

        <div className="gen-entropy-pills">
          <span className="pane-badge">{entropy.bits}-bit entropy</span>
          <span
            className="status-indicator"
            data-state={
              entropy.strength === "Weak"
                ? "error"
                : entropy.strength === "Moderate"
                  ? "idle"
                  : "ok"
            }
          >
            <span className="status-dot" />
            <span>{entropy.strength}</span>
          </span>
        </div>
      </div>

      {/* Output List */}
      <div className="pane-header">
        <div className="pane-title-group">
          <span className="pane-title">{activeSpec.label} Output</span>
          <span className="pane-badge">CSPRNG</span>
        </div>
        <span className="pane-metrics">{activeSpec.description}</span>
      </div>

      <div key={seed} className="gen-output-list">
        {items.length === 0 ? (
          <div className="gen-row">
            <span className="regex-muted-msg">Generating locally...</span>
          </div>
        ) : (
          items.map((value, idx) => (
            <div key={`${idx}-${value}`} className="gen-row">
              <span className="gen-row-idx">#{idx + 1}</span>
              <code className="gen-row-val">{value}</code>
              <button
                type="button"
                className="btn"
                onClick={() => handleCopy(`item-${idx}`, value)}
              >
                {copiedKey === `item-${idx}` ? <CheckIcon /> : <CopyIcon />}
                <span>{copiedKey === `item-${idx}` ? "Copied" : "Copy"}</span>
              </button>
            </div>
          ))
        )}
      </div>

      <div className="workbench-footer">
        <span className="status-indicator" data-state="ok">
          <span className="status-dot" />
          <span>
            Generated {items.length} value{items.length === 1 ? "" : "s"} via
            crypto.getRandomValues()
          </span>
        </span>
        <span>Zero Math.random() · Secrets never leave browser memory</span>
      </div>
    </section>
  );
}
