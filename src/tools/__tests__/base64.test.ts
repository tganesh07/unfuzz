import { describe, expect, it } from "vitest";
import {
  BASE64_SAMPLE_INPUT,
  DEFAULT_BASE64_OPTIONS,
  transformBase64,
} from "../base64";

describe("transformBase64", () => {
  it("returns empty output for empty string", () => {
    expect(transformBase64("", DEFAULT_BASE64_OPTIONS)).toEqual({
      ok: true,
      output: "",
      statusLabel: "Ready",
    });
  });

  it("encodes and decodes UTF-8 strings cleanly in standard mode", () => {
    const text = "Hello Unfuzz! café 日本語 🚀";
    const encoded = transformBase64(text, DEFAULT_BASE64_OPTIONS);
    expect(encoded.ok).toBe(true);
    if (encoded.ok) {
      const decoded = transformBase64(encoded.output, {
        ...DEFAULT_BASE64_OPTIONS,
        mode: "decode",
      });
      expect(decoded.ok && decoded.output).toBe(text);
    }
  });

  it("supports URL-safe variant, noPadding, and 76-char line wrapping", () => {
    // Bytes producing '+' and '/' and '=' in standard Base64: "subjects?_d=1>>>"
    const input = "subjects?_d=1>>>??" + "a".repeat(80);

    const urlSafe = transformBase64(input, {
      mode: "encode",
      variant: "url",
      noPadding: true,
      lineWrap: false,
    });
    expect(urlSafe.ok).toBe(true);
    if (urlSafe.ok) {
      expect(urlSafe.output).not.toContain("+");
      expect(urlSafe.output).not.toContain("/");
      expect(urlSafe.output).not.toContain("=");

      const decoded = transformBase64(urlSafe.output, {
        mode: "decode",
        variant: "url",
        noPadding: true,
        lineWrap: false,
      });
      expect(decoded.ok && decoded.output).toBe(input);
    }

    const wrapped = transformBase64(input, {
      mode: "encode",
      variant: "standard",
      noPadding: false,
      lineWrap: true,
    });
    expect(wrapped.ok).toBe(true);
    if (wrapped.ok) {
      const lines = wrapped.output.split("\n");
      expect(lines.length).toBeGreaterThan(1);
      expect(lines[0].length).toBe(76);

      const unwrapped = transformBase64(wrapped.output, {
        mode: "decode",
        variant: "standard",
        noPadding: false,
        lineWrap: true,
      });
      expect(unwrapped.ok && unwrapped.output).toBe(input);
    }
  });

  it("handles sample payload cleanly", () => {
    const res = transformBase64(BASE64_SAMPLE_INPUT, DEFAULT_BASE64_OPTIONS);
    expect(res.ok).toBe(true);
  });

  it("rejects invalid Base64 characters, bad lengths, and non-UTF8 bytes", () => {
    const badChars = transformBase64("not!valid@base64", {
      ...DEFAULT_BASE64_OPTIONS,
      mode: "decode",
    });
    expect(badChars.ok).toBe(false);

    const badLen = transformBase64("abcde", {
      ...DEFAULT_BASE64_OPTIONS,
      mode: "decode",
    });
    expect(badLen.ok).toBe(false);

    // 0xFF 0xFE is invalid UTF-8
    const invalidUtf8 = transformBase64("//4=", {
      ...DEFAULT_BASE64_OPTIONS,
      mode: "decode",
    });
    expect(invalidUtf8.ok).toBe(false);
    if (!invalidUtf8.ok) {
      expect(invalidUtf8.error.message).toMatch(/UTF-8/i);
    }
  });
});
