import { describe, expect, it } from "vitest";
import { DEFAULT_URL_OPTIONS, transformUrl, URL_SAMPLE_INPUT } from "../url";

describe("transformUrl", () => {
  it("returns empty output only for empty string and encodes whitespace", () => {
    expect(transformUrl("", DEFAULT_URL_OPTIONS)).toEqual({
      ok: true,
      output: "",
      statusLabel: "Ready",
    });

    const spaces = transformUrl("   ", {
      mode: "encode",
      scope: "component",
      spaceAsPlus: false,
    });
    expect(spaces.ok && spaces.output).toBe("%20%20%20");

    const plusSpaces = transformUrl("   ", {
      mode: "encode",
      scope: "component",
      spaceAsPlus: true,
    });
    expect(plusSpaces.ok && plusSpaces.output).toBe("+++");
  });

  it("encodes and decodes URI components vs full URIs", () => {
    const input = "https://bytebeauty.dev/search?q=a & b&x=1+2";

    const compEncoded = transformUrl(input, {
      mode: "encode",
      scope: "component",
      spaceAsPlus: false,
    });
    expect(compEncoded.ok && compEncoded.output).toBe(
      "https%3A%2F%2Fbytebeauty.dev%2Fsearch%3Fq%3Da%20%26%20b%26x%3D1%2B2",
    );

    const fullEncoded = transformUrl(input, {
      mode: "encode",
      scope: "full",
      spaceAsPlus: false,
    });
    expect(fullEncoded.ok && fullEncoded.output).toBe(
      "https://bytebeauty.dev/search?q=a%20&%20b&x=1+2",
    );

    if (compEncoded.ok) {
      const roundTrip = transformUrl(compEncoded.output, {
        mode: "decode",
        scope: "component",
        spaceAsPlus: false,
      });
      expect(roundTrip.ok && roundTrip.output).toBe(input);
    }

    if (fullEncoded.ok) {
      const roundTripFull = transformUrl(fullEncoded.output, {
        mode: "decode",
        scope: "full",
        spaceAsPlus: false,
      });
      expect(roundTripFull.ok && roundTripFull.output).toBe(input);
    }
  });

  it("supports Space as '+' form-style encoding and decoding", () => {
    const text = "hello world + byte beauty";

    const encoded = transformUrl(text, {
      mode: "encode",
      scope: "component",
      spaceAsPlus: true,
    });
    expect(encoded.ok && encoded.output).toBe("hello+world+%2B+byte+beauty");

    if (encoded.ok) {
      const decoded = transformUrl(encoded.output, {
        mode: "decode",
        scope: "component",
        spaceAsPlus: true,
      });
      expect(decoded.ok && decoded.output).toBe(text);
    }
  });

  it("round-trips multi-byte UTF-8 characters and sample input", () => {
    const unicode = "café 日本語 🚀 & 100%";
    const encoded = transformUrl(unicode, DEFAULT_URL_OPTIONS);
    expect(encoded.ok).toBe(true);
    if (encoded.ok) {
      const decoded = transformUrl(encoded.output, {
        ...DEFAULT_URL_OPTIONS,
        mode: "decode",
      });
      expect(decoded.ok && decoded.output).toBe(unicode);
    }

    const sampleRes = transformUrl(URL_SAMPLE_INPUT, DEFAULT_URL_OPTIONS);
    expect(sampleRes.ok).toBe(true);
  });

  it("returns a helpful error for malformed percent-encoding", () => {
    const badEscape = transformUrl("bad%2Gvalue", {
      mode: "decode",
      scope: "component",
      spaceAsPlus: false,
    });
    expect(badEscape.ok).toBe(false);
    if (!badEscape.ok) {
      expect(badEscape.error.message).toMatch(/percent-encoding/i);
    }

    const truncatedUtf8 = transformUrl("%E0%A4%A", {
      mode: "decode",
      scope: "full",
      spaceAsPlus: false,
    });
    expect(truncatedUtf8.ok).toBe(false);
  });
});
