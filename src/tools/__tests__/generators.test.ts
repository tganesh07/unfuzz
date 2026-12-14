import { describe, expect, it } from "vitest";
import {
  DEFAULT_GENERATORS_OPTIONS,
  estimateEntropyBits,
  generateApiKey,
  generateBatch,
  generateHexSecret,
  generatePassword,
  generateUuidV4,
  generateUuidV7,
} from "../generators";

describe("UUID & secret generators", () => {
  it("generates RFC 4122 UUID v4 and RFC 9562 time-ordered UUID v7", () => {
    const v4 = generateUuidV4(true, false);
    expect(v4).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );

    const v4NoHyphenUpper = generateUuidV4(false, true);
    expect(v4NoHyphenUpper).toMatch(/^[0-9A-F]{32}$/);

    const t1 = 1_768_487_400_000;
    const t2 = 1_768_487_405_000;
    const v7a = generateUuidV7(true, false, t1);
    const v7b = generateUuidV7(true, false, t2);
    expect(v7a).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(v7a < v7b).toBe(true);
  });

  it("generates URL-safe API keys and hex secrets with exact entropy", () => {
    const apiKey = generateApiKey(32, "sk_live_");
    expect(apiKey.startsWith("sk_live_")).toBe(true);
    expect(apiKey).toMatch(/^sk_live_[A-Za-z0-9_-]{43}$/);

    const hex = generateHexSecret(32, false);
    expect(hex).toMatch(/^[0-9a-f]{64}$/);

    expect(
      estimateEntropyBits({
        ...DEFAULT_GENERATORS_OPTIONS,
        mode: "hex-secret",
        secretBytes: 32,
      }),
    ).toEqual({ bits: 256, strength: "Very Strong" });
  });

  it("generates CSPRNG passwords respecting length, charset, and excludeAmbiguous", () => {
    const pw = generatePassword({
      ...DEFAULT_GENERATORS_OPTIONS,
      mode: "password",
      passwordLength: 40,
      includeUpper: true,
      includeLower: true,
      includeDigits: true,
      includeSymbols: false,
      excludeAmbiguous: true,
    });
    expect(pw).toHaveLength(40);
    expect(pw).not.toMatch(/[0O1lI]/);
    expect(pw).toMatch(/^[A-Za-z0-9]+$/);

    const batch = generateBatch({
      ...DEFAULT_GENERATORS_OPTIONS,
      mode: "uuid-v4",
      count: 10,
    });
    expect(batch).toHaveLength(10);
    expect(new Set(batch).size).toBe(10);
  });
});
