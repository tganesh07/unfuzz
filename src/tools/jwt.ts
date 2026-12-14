import { sortJsonKeysDeep } from "./json";
import type { FormatResult, JwtDecoderOptions } from "./types";

export const DEFAULT_JWT_OPTIONS: JwtDecoderOptions = {
  sortKeys: false,
};

export type JwtTemporalStatus =
  | "valid"
  | "expired"
  | "not-yet-valid"
  | "no-expiry";

export interface JwtClaimItem {
  key: string;
  label: string;
  rawValue: string;
  utcIso?: string;
  localFormatted?: string;
  relative?: string;
  statusTone?: "ok" | "error" | "warn" | "neutral";
}

export interface JwtDecodedData {
  rawHeaderSegment: string;
  rawPayloadSegment: string;
  rawSignatureSegment: string;
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  headerJson: string;
  payloadJson: string;
  algorithm: string;
  tokenType: string;
  keyId: string | null;
  signatureByteLength: number;
  isUnsecuredAlg: boolean;
  temporalStatus: JwtTemporalStatus;
  temporalLabel: string;
  claims: JwtClaimItem[];
}

export type JwtDecodeResult =
  | {
      ok: true;
      empty: true;
    }
  | {
      ok: true;
      empty: false;
      data: JwtDecodedData;
    }
  | {
      ok: false;
      error: {
        message: string;
      };
    };

const utf8Decoder = new TextDecoder("utf-8", { fatal: true });
const utf8Encoder = new TextEncoder();

export function encodeBase64Url(text: string): string {
  const bytes = utf8Encoder.encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeBase64UrlToBytes(segment: string): Uint8Array {
  if (segment.length === 0) {
    return new Uint8Array(0);
  }
  if (!/^[A-Za-z0-9_-]+={0,2}$/.test(segment)) {
    throw new Error("Contains invalid Base64URL characters.");
  }

  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const mod = normalized.length % 4;
  if (mod === 1) {
    throw new Error("Invalid Base64URL segment length.");
  }
  const padded = mod === 0 ? normalized : normalized + "=".repeat(4 - mod);

  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function decodeBase64Url(segment: string): string {
  const bytes = decodeBase64UrlToBytes(segment);
  return utf8Decoder.decode(bytes);
}

function buildSampleJwt(): string {
  const header = JSON.stringify({
    alg: "RS256",
    typ: "JWT",
    kid: "unfuzz-key-2026-01",
  });
  const payload = JSON.stringify({
    iss: "https://auth.unfuzz.app",
    sub: "usr_94821",
    aud: "unfuzz-api",
    name: "Ada Lovelace",
    role: "staff-engineer",
    scopes: ["sql:format", "json:validate", "diff:compare"],
    iat: 1796000000,
    nbf: 1796000000,
    exp: 1924991999,
    jti: "tok_01j9x7m4p2q8r5",
  });
  return `${encodeBase64Url(header)}.${encodeBase64Url(payload)}.dW5mdXp6X3NhbXBsZV9zaWduYXR1cmVfbm90X2Zvcl9wcm9kX3VzZQ`;
}

export const JWT_SAMPLE_INPUT = buildSampleJwt();

function cleanTokenInput(raw: string): string {
  let token = raw.trim();
  // Strip optional Authorization: Bearer prefix
  token = token.replace(/^Authorization:\s*/i, "").trim();
  token = token.replace(/^Bearer\s+/i, "").trim();
  // Strip wrapping quotes if copied from JSON/code
  if (
    (token.startsWith('"') && token.endsWith('"')) ||
    (token.startsWith("'") && token.endsWith("'"))
  ) {
    token = token.slice(1, -1).trim();
  }
  // Remove accidental line breaks inside wrapped tokens
  token = token.replace(/\s+/g, "");
  return token;
}

export function formatRelativeDuration(diffSeconds: number): string {
  const abs = Math.abs(Math.round(diffSeconds));
  const future = diffSeconds >= 0;

  if (abs < 5) {
    return "just now";
  }

  const units: ReadonlyArray<{ label: string; secs: number }> = [
    { label: "y", secs: 365 * 24 * 3600 },
    { label: "d", secs: 24 * 3600 },
    { label: "h", secs: 3600 },
    { label: "m", secs: 60 },
    { label: "s", secs: 1 },
  ];

  const parts: string[] = [];
  let remaining = abs;
  for (const unit of units) {
    if (remaining >= unit.secs) {
      const count = Math.floor(remaining / unit.secs);
      parts.push(`${count}${unit.label}`);
      remaining -= count * unit.secs;
      if (parts.length === 2) {
        break;
      }
    }
  }

  const span = parts.join(" ");
  return future ? `in ${span}` : `${span} ago`;
}

function formatLocalTimestamp(epochSeconds: number): string {
  const date = new Date(epochSeconds * 1000);
  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZoneName: "short",
    }).format(date);
  } catch {
    return date.toUTCString();
  }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseJsonObjectSegment(
  segment: string,
  sectionName: "Header" | "Payload",
): Record<string, unknown> {
  let decodedText: string;
  try {
    decodedText = decodeBase64Url(segment);
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Invalid Base64URL.";
    throw new Error(`${sectionName} Base64URL decoding failed: ${reason}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decodedText);
  } catch {
    throw new Error(`${sectionName} does not contain valid JSON.`);
  }

  if (!isPlainRecord(parsed)) {
    throw new Error(`${sectionName} must decode to a JSON object.`);
  }

  return parsed;
}

const REGISTERED_CLAIM_LABELS: ReadonlyArray<{
  key: string;
  label: string;
  isTimestamp?: boolean;
}> = [
  { key: "exp", label: "Expires At (exp)", isTimestamp: true },
  { key: "nbf", label: "Not Before (nbf)", isTimestamp: true },
  { key: "iat", label: "Issued At (iat)", isTimestamp: true },
  { key: "iss", label: "Issuer (iss)" },
  { key: "sub", label: "Subject (sub)" },
  { key: "aud", label: "Audience (aud)" },
  { key: "jti", label: "JWT ID (jti)" },
];

export function decodeJwt(
  input: string,
  options: JwtDecoderOptions = DEFAULT_JWT_OPTIONS,
  nowMs: number = Date.now(),
): JwtDecodeResult {
  if (input.trim().length === 0) {
    return { ok: true, empty: true };
  }

  const token = cleanTokenInput(input);
  const parts = token.split(".");

  if (parts.length !== 3) {
    return {
      ok: false,
      error: {
        message: `Expected 3 dot-separated JWT segments (header.payload.signature), found ${parts.length}.`,
      },
    };
  }

  const [rawHeaderSegment, rawPayloadSegment, rawSignatureSegment] = parts;

  if (!rawHeaderSegment || !rawPayloadSegment) {
    return {
      ok: false,
      error: {
        message: "JWT header and payload segments cannot be empty.",
      },
    };
  }

  try {
    const header = parseJsonObjectSegment(rawHeaderSegment, "Header");
    const payload = parseJsonObjectSegment(rawPayloadSegment, "Payload");

    let signatureByteLength = 0;
    if (rawSignatureSegment.length > 0) {
      try {
        signatureByteLength = decodeBase64UrlToBytes(rawSignatureSegment).length;
      } catch {
        return {
          ok: false,
          error: {
            message: "Signature segment contains invalid Base64URL characters.",
          },
        };
      }
    }

    const displayHeader = options.sortKeys ? sortJsonKeysDeep(header) : header;
    const displayPayload = options.sortKeys
      ? sortJsonKeysDeep(payload)
      : payload;

    const algorithm =
      typeof header.alg === "string" && header.alg.length > 0
        ? header.alg
        : "unknown";
    const tokenType =
      typeof header.typ === "string" && header.typ.length > 0
        ? header.typ
        : "JWT";
    const keyId =
      typeof header.kid === "string" && header.kid.length > 0
        ? header.kid
        : null;
    const isUnsecuredAlg = algorithm.toLowerCase() === "none";

    const nowSec = nowMs / 1000;
    const exp = typeof payload.exp === "number" ? payload.exp : null;
    const nbf = typeof payload.nbf === "number" ? payload.nbf : null;

    let temporalStatus: JwtTemporalStatus = "no-expiry";
    let temporalLabel = "No expiration (exp)";

    if (exp !== null && exp <= nowSec) {
      temporalStatus = "expired";
      temporalLabel = `Expired · ${formatRelativeDuration(exp - nowSec)}`;
    } else if (nbf !== null && nbf > nowSec) {
      temporalStatus = "not-yet-valid";
      temporalLabel = `Not yet valid · starts ${formatRelativeDuration(nbf - nowSec)}`;
    } else if (exp !== null) {
      temporalStatus = "valid";
      temporalLabel = `Valid · expires ${formatRelativeDuration(exp - nowSec)}`;
    }

    const claims: JwtClaimItem[] = [];
    for (const spec of REGISTERED_CLAIM_LABELS) {
      const value = payload[spec.key];
      if (value === undefined) {
        continue;
      }

      if (spec.isTimestamp && typeof value === "number" && Number.isFinite(value)) {
        const diffSec = value - nowSec;
        const date = new Date(value * 1000);
        let statusTone: JwtClaimItem["statusTone"] = "neutral";
        if (spec.key === "exp") {
          statusTone = diffSec <= 0 ? "error" : "ok";
        } else if (spec.key === "nbf") {
          statusTone = diffSec > 0 ? "warn" : "ok";
        }

        claims.push({
          key: spec.key,
          label: spec.label,
          rawValue: String(value),
          utcIso: Number.isNaN(date.getTime()) ? undefined : date.toISOString(),
          localFormatted: formatLocalTimestamp(value),
          relative: formatRelativeDuration(diffSec),
          statusTone,
        });
      } else {
        const formatted =
          typeof value === "string" ? value : JSON.stringify(value);
        claims.push({
          key: spec.key,
          label: spec.label,
          rawValue: formatted,
          statusTone: "neutral",
        });
      }
    }

    return {
      ok: true,
      empty: false,
      data: {
        rawHeaderSegment,
        rawPayloadSegment,
        rawSignatureSegment,
        header,
        payload,
        headerJson: JSON.stringify(displayHeader, null, 2),
        payloadJson: JSON.stringify(displayPayload, null, 2),
        algorithm,
        tokenType,
        keyId,
        signatureByteLength,
        isUnsecuredAlg,
        temporalStatus,
        temporalLabel,
        claims,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        message:
          err instanceof Error ? err.message : "Unable to decode JWT token.",
      },
    };
  }
}

export function runJwtPreview(
  input: string,
  options: JwtDecoderOptions = DEFAULT_JWT_OPTIONS,
): FormatResult {
  const res = decodeJwt(input, options);
  if (!res.ok) {
    return { ok: false, output: "", error: res.error };
  }
  if (res.empty) {
    return { ok: true, output: "", statusLabel: "Ready" };
  }
  return {
    ok: true,
    output: res.data.payloadJson,
    statusLabel: `${res.data.algorithm} · ${res.data.temporalLabel}`,
  };
}
