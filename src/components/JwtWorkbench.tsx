"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  decodeJwt,
  DEFAULT_JWT_OPTIONS,
  JWT_SAMPLE_INPUT,
} from "@/tools/jwt";
import { formatBytes, measureText } from "@/tools/metrics";
import type { JwtDecoderOptions } from "@/tools/types";
import { CodeEditor } from "./CodeEditor";
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  LockIcon,
  PasteIcon,
  SparkleIcon,
  TrashIcon,
} from "./Icons";

const subscribeNoop = () => () => {};
const STATIC_FALLBACK_NOW_MS = Date.UTC(2026, 11, 14, 0, 0, 0);

export function JwtWorkbench() {
  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const [nowMs, setNowMs] = useState<number>(STATIC_FALLBACK_NOW_MS);
  const [input, setInput] = useState<string>(JWT_SAMPLE_INPUT);
  const [options, setOptions] = useState<JwtDecoderOptions>(DEFAULT_JWT_OPTIONS);
  const [copiedTarget, setCopiedTarget] = useState<"payload" | "header" | null>(
    null,
  );
  const [notice, setNotice] = useState<string | null>(null);

  const copyTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const syncNow = () => setNowMs(Date.now());
    const initTimer = window.setTimeout(syncNow, 0);
    const intervalId = window.setInterval(syncNow, 15_000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(intervalId);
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

  const result = useMemo(
    () => decodeJwt(input, options, nowMs),
    [input, options, nowMs],
  );

  const tokenMetrics = useMemo(() => measureText(input), [input]);

  const handleLoadSample = useCallback(() => {
    setInput(JWT_SAMPLE_INPUT);
  }, []);

  const handlePaste = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard?.readText) {
      showNotice(
        "Clipboard read is unavailable in this browser. Press Cmd/Ctrl+V in the token input.",
      );
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      setInput(text);
    } catch {
      showNotice(
        "Clipboard permission denied. Press Cmd/Ctrl+V directly in the token input.",
      );
    }
  }, [showNotice]);

  const handleClear = useCallback(() => {
    setInput("");
  }, []);

  const handleCopyJson = useCallback(
    async (target: "payload" | "header") => {
      if (!result.ok || result.empty) {
        return;
      }
      const text =
        target === "payload" ? result.data.payloadJson : result.data.headerJson;
      try {
        await navigator.clipboard.writeText(text);
        setCopiedTarget(target);
        if (copyTimerRef.current !== null) {
          window.clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedTarget(null);
        }, 1800);
      } catch {
        showNotice(
          "Unable to copy automatically. Select the decoded JSON and press Cmd/Ctrl+C.",
        );
      }
    },
    [result, showNotice],
  );

  const decoded = result.ok && !result.empty ? result.data : null;

  const statusState = !result.ok
    ? "error"
    : !decoded
      ? "idle"
      : decoded.temporalStatus === "expired"
        ? "error"
        : decoded.temporalStatus === "not-yet-valid" || decoded.isUnsecuredAlg
          ? "pending"
          : "ok";

  const statusText = !result.ok
    ? "Invalid JWT"
    : !decoded
      ? "Ready"
      : `${decoded.algorithm} · ${decoded.temporalLabel}`;

  return (
    <section className="workbench" aria-label="JWT Decoder workbench">
      {/* Control Toolbar */}
      <div className="workbench-toolbar">
        <div className="toolbar-group" role="group" aria-label="Token metadata">
          {decoded ? (
            <>
              <span
                className={`jwt-status-badge jwt-status-${decoded.temporalStatus}`}
              >
                {decoded.temporalLabel}
              </span>
              <span
                className={`jwt-meta-pill${decoded.isUnsecuredAlg ? " jwt-meta-warn" : ""}`}
                title={
                  decoded.isUnsecuredAlg
                    ? "Algorithm 'none' indicates an unsigned token"
                    : "Signing algorithm declared in header"
                }
              >
                alg: {decoded.algorithm}
              </span>
              <span className="jwt-meta-pill">typ: {decoded.tokenType}</span>
              {decoded.keyId && (
                <span className="jwt-meta-pill">kid: {decoded.keyId}</span>
              )}
            </>
          ) : (
            <span className="jwt-meta-pill">
              Paste a JWT or Authorization: Bearer token
            </span>
          )}

          <button
            type="button"
            className="toggle-chip"
            role="switch"
            aria-checked={options.sortKeys}
            data-checked={options.sortKeys}
            onClick={() =>
              setOptions((prev) => ({ ...prev, sortKeys: !prev.sortKeys }))
            }
          >
            <span className="toggle-indicator" aria-hidden="true">
              {options.sortKeys ? "✓" : ""}
            </span>
            <span>Sort keys</span>
          </button>
        </div>

        <div className="toolbar-group" role="group" aria-label="JWT actions">
          <button
            type="button"
            className="btn"
            onClick={handleLoadSample}
            title="Load sample JWT"
          >
            <SparkleIcon />
            <span>Sample</span>
          </button>

          <button
            type="button"
            className="btn"
            onClick={handlePaste}
            title="Paste token from clipboard"
          >
            <PasteIcon />
            <span>Paste</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleClear}
            disabled={input.length === 0}
            title="Clear token"
          >
            <TrashIcon />
            <span>Clear</span>
          </button>

          <button
            type="button"
            className="btn"
            onClick={() => handleCopyJson("header")}
            disabled={!decoded}
            title="Copy decoded header JSON"
          >
            {copiedTarget === "header" ? <CheckIcon /> : <CopyIcon />}
            <span>{copiedTarget === "header" ? "Copied" : "Copy Header"}</span>
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleCopyJson("payload")}
            disabled={!decoded}
            title="Copy decoded payload JSON"
          >
            {copiedTarget === "payload" ? <CheckIcon /> : <CopyIcon />}
            <span>
              {copiedTarget === "payload" ? "Copied" : "Copy Payload"}
            </span>
          </button>
        </div>
      </div>

      {/* Inline Error Banner */}
      {!result.ok && (
        <div className="error-banner" role="alert">
          <AlertIcon />
          <div className="error-banner-body">
            <span className="error-banner-title">Invalid JWT</span>
            <span className="error-message">{result.error.message}</span>
          </div>
        </div>
      )}

      {/* Unsecured alg:none Warning */}
      {decoded?.isUnsecuredAlg && (
        <div className="large-payload-banner" role="status">
          <span>
            Warning: Header declares <code>alg: &quot;none&quot;</code> — this
            token is unsigned and should never be trusted for authentication.
          </span>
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

      {/* Encoded JWT Input Area */}
      <div className="jwt-input-section">
        <div className="pane-header">
          <span className="pane-title">
            <span>Encoded JWT Token</span>
            <span className="pane-lang-tag">Bearer auto-stripped</span>
          </span>
          <span className="pane-mini-metrics">
            {tokenMetrics.chars} ch · {formatBytes(tokenMetrics.bytes)}
          </span>
        </div>
        <textarea
          className="jwt-token-textarea"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste a JWT (eyJhbGci...) or Authorization: Bearer eyJ... — decoded 100% locally in memory"
          aria-label="Encoded JWT token input"
          spellCheck={false}
          rows={3}
        />
      </div>

      {/* Side-by-Side Decoded Header & Payload Panes */}
      <div className="editor-split">
        <div className="editor-pane">
          <div className="pane-header">
            <span className="pane-title">
              <span>Header</span>
              <span className="pane-lang-tag">JSON</span>
            </span>
            <span className="pane-mini-metrics">
              {decoded ? `${decoded.rawHeaderSegment.length} b64 chars` : "—"}
            </span>
          </div>
          <div className="editor-host jwt-editor-host">
            <CodeEditor
              value={decoded?.headerJson ?? ""}
              language="json"
              readOnly
              placeholder="Decoded JWT header will appear here..."
              ariaLabel="Decoded JWT header JSON"
            />
          </div>
        </div>

        <div className="editor-pane">
          <div className="pane-header">
            <span className="pane-title">
              <span>Payload (Claims)</span>
              <span className="pane-lang-tag">JSON</span>
            </span>
            <span className="pane-mini-metrics">
              {decoded ? `${decoded.rawPayloadSegment.length} b64 chars` : "—"}
            </span>
          </div>
          <div className="editor-host jwt-editor-host">
            <CodeEditor
              value={decoded?.payloadJson ?? ""}
              language="json"
              readOnly
              placeholder="Decoded JWT payload claims will appear here..."
              ariaLabel="Decoded JWT payload JSON"
            />
          </div>
        </div>
      </div>

      {/* Registered Claims Inspector + Signature Note */}
      {decoded && (
        <div className="jwt-inspector">
          <div className="jwt-inspector-header">
            <span className="pane-title">
              <span>Standard Claims Inspector</span>
              <span className="pane-lang-tag">
                {decoded.claims.length} detected
              </span>
            </span>
            <span className="jwt-sig-note">
              <LockIcon width={13} height={13} />
              <span>
                Signature: {decoded.signatureByteLength} bytes · Not verified
                cryptographically (inspection only)
              </span>
            </span>
          </div>

          {decoded.claims.length > 0 ? (
            <div className="jwt-claims-grid">
              {decoded.claims.map((claim) => (
                <div key={claim.key} className="jwt-claim-card">
                  <div className="jwt-claim-top">
                    <span className="jwt-claim-label">{claim.label}</span>
                    {claim.relative && (
                      <span
                        className={`jwt-claim-rel jwt-tone-${claim.statusTone ?? "neutral"}`}
                      >
                        {claim.relative}
                      </span>
                    )}
                  </div>
                  <div className="jwt-claim-value">
                    {claim.utcIso
                      ? isClient && claim.localFormatted
                        ? claim.localFormatted
                        : claim.utcIso
                      : claim.rawValue}
                  </div>
                  {claim.utcIso && (
                    <div className="jwt-claim-sub">
                      <span>UTC: {claim.utcIso}</span>
                      <span>·</span>
                      <span>Epoch: {claim.rawValue}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="jwt-claims-empty">
              No registered JWT claims (<code>exp</code>, <code>iat</code>,{" "}
              <code>nbf</code>, <code>iss</code>, <code>sub</code>,{" "}
              <code>aud</code>, <code>jti</code>) found in payload.
            </div>
          )}
        </div>
      )}

      {/* Live Status Footer */}
      <div className="workbench-footer" aria-live="polite">
        <span className="status-pill" data-state={statusState}>
          <span className="status-dot" aria-hidden="true" />
          <span>{statusText}</span>
        </span>

        <div className="footer-metrics-row">
          <span className="metric-group">
            <span className="metric-label">Token:</span>
            <span className="metric-value">
              {tokenMetrics.chars} chars · {formatBytes(tokenMetrics.bytes)}
            </span>
          </span>
          <span className="metric-group">
            <span className="metric-label">Privacy:</span>
            <span className="metric-value">Decoded in memory only</span>
          </span>
        </div>
      </div>
    </section>
  );
}
