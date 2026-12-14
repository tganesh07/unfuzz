import { describe, expect, it } from "vitest";
import {
  computeAllHashes,
  computeMd5Bytes,
  DEFAULT_HASH_OPTIONS,
  encodeDigestBytes,
  findMatchingHash,
} from "../hash";

describe("hash & HMAC generator", () => {
  it("matches RFC 1321 MD5 test vectors", () => {
    const enc = new TextEncoder();
    expect(encodeDigestBytes(computeMd5Bytes(enc.encode("")), "hex")).toBe(
      "d41d8cd98f00b204e9800998ecf8427e",
    );
    expect(encodeDigestBytes(computeMd5Bytes(enc.encode("abc")), "hex")).toBe(
      "900150983cd24fb0d6963f7d28e17f72",
    );
    expect(
      encodeDigestBytes(computeMd5Bytes(enc.encode("message digest")), "hex"),
    ).toBe("f96b697d7cb7938d525a2f31aaf161d0");
  });

  it("matches NIST SHA-1 / SHA-256 / SHA-384 / SHA-512 vectors via Web Crypto", async () => {
    const entries = await computeAllHashes("abc", DEFAULT_HASH_OPTIONS);
    const byId = Object.fromEntries(entries.map((e) => [e.id, e.value]));

    expect(byId.sha1).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
    expect(byId.sha256).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    expect(byId.sha384).toBe(
      "cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7",
    );
    expect(byId.sha512).toBe(
      "ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f",
    );
  });

  it("computes RFC 4231 HMAC-SHA256 & HMAC-SHA512 when a secret is provided", async () => {
    const entries = await computeAllHashes("what do ya want for nothing?", {
      encoding: "hex",
      hmacSecret: "Jefe",
    });
    const byId = Object.fromEntries(entries.map((e) => [e.id, e.value]));

    expect(byId["hmac-sha256"]).toBe(
      "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
    );
    expect(byId["hmac-sha512"]).toBe(
      "164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea2505549758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737",
    );
  });

  it("supports HEX uppercase, Base64 encoding, and case-insensitive hash verification", async () => {
    const upper = await computeAllHashes("abc", {
      encoding: "HEX",
      hmacSecret: "",
    });
    const sha256Upper = upper.find((e) => e.id === "sha256")!.value;
    expect(sha256Upper).toBe(
      "BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD",
    );
    expect(findMatchingHash(upper, sha256Upper.toLowerCase())?.id).toBe(
      "sha256",
    );
    expect(findMatchingHash(upper, "deadbeef")).toBeNull();

    const b64 = await computeAllHashes("abc", {
      encoding: "base64",
      hmacSecret: "",
    });
    expect(b64.find((e) => e.id === "sha256")?.value).toBe(
      "ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=",
    );
  });
});
