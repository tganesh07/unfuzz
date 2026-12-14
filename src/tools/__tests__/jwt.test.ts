import { describe, expect, it } from "vitest";
import {
  decodeJwt,
  DEFAULT_JWT_OPTIONS,
  encodeBase64Url,
  formatRelativeDuration,
  JWT_SAMPLE_INPUT,
} from "../jwt";

function makeJwt(
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
  signature = "c2lnbmF0dXJl",
): string {
  return `${encodeBase64Url(JSON.stringify(header))}.${encodeBase64Url(JSON.stringify(payload))}.${signature}`;
}

describe("decodeJwt", () => {
  it("returns empty state for blank input", () => {
    expect(decodeJwt("")).toEqual({ ok: true, empty: true });
    expect(decodeJwt("   \n\t ")).toEqual({ ok: true, empty: true });
  });

  it("decodes the sample JWT cleanly with header, payload, and claims", () => {
    const nowMs = Date.UTC(2026, 11, 14, 0, 0, 0);
    const result = decodeJwt(JWT_SAMPLE_INPUT, DEFAULT_JWT_OPTIONS, nowMs);

    expect(result.ok).toBe(true);
    if (result.ok && !result.empty) {
      expect(result.data.algorithm).toBe("RS256");
      expect(result.data.tokenType).toBe("JWT");
      expect(result.data.keyId).toBe("unfuzz-key-2026-01");
      expect(result.data.temporalStatus).toBe("valid");
      expect(result.data.isUnsecuredAlg).toBe(false);
      expect(result.data.payload.sub).toBe("usr_94821");
      expect(result.data.claims.some((c) => c.key === "exp")).toBe(true);
      expect(result.data.claims.some((c) => c.key === "iss")).toBe(true);
    }
  });

  it("strips Authorization: Bearer prefix, quotes, and internal whitespace", () => {
    const nowMs = Date.UTC(2026, 11, 14, 0, 0, 0);
    const wrapped = `  Authorization: Bearer "${JWT_SAMPLE_INPUT.slice(0, 30)}\n${JWT_SAMPLE_INPUT.slice(30)}"  `;
    const result = decodeJwt(wrapped, DEFAULT_JWT_OPTIONS, nowMs);

    expect(result.ok).toBe(true);
    if (result.ok && !result.empty) {
      expect(result.data.payload.sub).toBe("usr_94821");
    }
  });

  it("decodes UTF-8 unicode claims accurately and supports recursive key sorting", () => {
    const token = makeJwt(
      { typ: "JWT", alg: "HS256" },
      { z_key: "café 日本語 🚀", a_key: 1 },
    );

    const unsorted = decodeJwt(token, { sortKeys: false });
    const sorted = decodeJwt(token, { sortKeys: true });

    expect(unsorted.ok && !unsorted.empty && unsorted.data.payload.z_key).toBe(
      "café 日本語 🚀",
    );
    expect(sorted.ok && !sorted.empty).toBe(true);
    if (sorted.ok && !sorted.empty) {
      expect(sorted.data.headerJson.indexOf('"alg"')).toBeLessThan(
        sorted.data.headerJson.indexOf('"typ"'),
      );
      expect(sorted.data.payloadJson.indexOf('"a_key"')).toBeLessThan(
        sorted.data.payloadJson.indexOf('"z_key"'),
      );
    }
  });

  it("classifies expired, not-yet-valid, valid, and no-expiry tokens accurately", () => {
    const nowSec = 1_800_000_000;
    const nowMs = nowSec * 1000;

    const expired = decodeJwt(
      makeJwt({ alg: "HS256" }, { exp: nowSec - 3600 }),
      DEFAULT_JWT_OPTIONS,
      nowMs,
    );
    expect(expired.ok && !expired.empty && expired.data.temporalStatus).toBe(
      "expired",
    );

    const notYetValid = decodeJwt(
      makeJwt({ alg: "HS256" }, { nbf: nowSec + 600, exp: nowSec + 7200 }),
      DEFAULT_JWT_OPTIONS,
      nowMs,
    );
    expect(
      notYetValid.ok && !notYetValid.empty && notYetValid.data.temporalStatus,
    ).toBe("not-yet-valid");

    const valid = decodeJwt(
      makeJwt({ alg: "HS256" }, { nbf: nowSec - 60, exp: nowSec + 3600 }),
      DEFAULT_JWT_OPTIONS,
      nowMs,
    );
    expect(valid.ok && !valid.empty && valid.data.temporalStatus).toBe("valid");

    const noExp = decodeJwt(
      makeJwt({ alg: "HS256" }, { sub: "svc-account" }),
      DEFAULT_JWT_OPTIONS,
      nowMs,
    );
    expect(noExp.ok && !noExp.empty && noExp.data.temporalStatus).toBe(
      "no-expiry",
    );
  });

  it("flags alg: none tokens as unsecured", () => {
    const token = makeJwt({ alg: "none", typ: "JWT" }, { sub: "test" }, "");
    const res = decodeJwt(token);
    expect(res.ok).toBe(true);
    if (res.ok && !res.empty) {
      expect(res.data.isUnsecuredAlg).toBe(true);
      expect(res.data.signatureByteLength).toBe(0);
    }
  });

  it("returns clear errors for malformed JWT inputs", () => {
    const twoParts = decodeJwt("abc.def");
    expect(twoParts.ok).toBe(false);
    if (!twoParts.ok) {
      expect(twoParts.error.message).toMatch(/3 dot-separated/i);
    }

    const badBase64 = decodeJwt("!!!.eyJhIjoxfQ.sig");
    expect(badBase64.ok).toBe(false);
    if (!badBase64.ok) {
      expect(badBase64.error.message).toMatch(/Header Base64URL/i);
    }

    const nonJsonPayload = decodeJwt(
      `${encodeBase64Url('{"alg":"HS256"}')}.${encodeBase64Url("not-json")}.sig`,
    );
    expect(nonJsonPayload.ok).toBe(false);
    if (!nonJsonPayload.ok) {
      expect(nonJsonPayload.error.message).toMatch(/valid JSON/i);
    }
  });

  it("formats relative durations concisely", () => {
    expect(formatRelativeDuration(2)).toBe("just now");
    expect(formatRelativeDuration(3665)).toBe("in 1h 1m");
    expect(formatRelativeDuration(-90000)).toBe("1d 1h ago");
  });
});
