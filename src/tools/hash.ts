import type { FormatResult, HashGeneratorOptions, HashOutputEncoding } from "./types";

export const DEFAULT_HASH_OPTIONS: HashGeneratorOptions = {
  encoding: "hex",
  hmacSecret: "",
};

export const HASH_SAMPLE_INPUT = `{"event":"invoice.paid","id":"evt_2026_9182","amount":4900,"currency":"usd"}`;

export interface HashDigestEntry {
  id: string;
  label: string;
  bits: number;
  value: string;
  isHmac: boolean;
  note?: string;
}

const utf8Encoder = new TextEncoder();

export function encodeDigestBytes(
  bytes: Uint8Array,
  encoding: HashOutputEncoding,
): string {
  if (encoding === "base64") {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  let hex = "";
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return encoding === "HEX" ? hex.toUpperCase() : hex;
}

// Pure TypeScript RFC 1321 MD5 implementation (Web Crypto omits MD5)
const MD5_SHIFT = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5,
  9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11,
  16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15,
  21,
];

const MD5_K = Array.from(
  { length: 64 },
  (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0,
);

export function computeMd5Bytes(data: Uint8Array): Uint8Array {
  const origLen = data.length;
  const bitLen = origLen * 8;
  const padLen = ((56 - ((origLen + 1) % 64)) + 64) % 64;
  const totalLen = origLen + 1 + padLen + 8;

  const buffer = new Uint8Array(totalLen);
  buffer.set(data, 0);
  buffer[origLen] = 0x80;

  const view = new DataView(buffer.buffer);
  view.setUint32(totalLen - 8, bitLen >>> 0, true);
  view.setUint32(totalLen - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const M = new Uint32Array(16);

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let j = 0; j < 16; j += 1) {
      M[j] = view.getUint32(offset + j * 4, true);
    }

    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;

    for (let i = 0; i < 64; i += 1) {
      let F: number;
      let g: number;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }

      const temp = D;
      D = C;
      C = B;
      const sum = (A + F + MD5_K[i] + M[g]) >>> 0;
      const shift = MD5_SHIFT[i];
      const rotated = ((sum << shift) | (sum >>> (32 - shift))) >>> 0;
      B = (B + rotated) >>> 0;
      A = temp;
    }

    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return out;
}

async function computeSubtleDigest(
  algorithm: "SHA-1" | "SHA-256" | "SHA-384" | "SHA-512",
  bytes: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array> {
  const digest = await globalThis.crypto.subtle.digest(algorithm, bytes);
  return new Uint8Array(digest);
}

async function computeSubtleHmac(
  hash: "SHA-256" | "SHA-512",
  keyBytes: Uint8Array<ArrayBuffer>,
  dataBytes: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array> {
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: { name: hash } },
    false,
    ["sign"],
  );
  const sig = await globalThis.crypto.subtle.sign("HMAC", key, dataBytes);
  return new Uint8Array(sig);
}

export async function computeAllHashes(
  input: string,
  options: HashGeneratorOptions = DEFAULT_HASH_OPTIONS,
): Promise<HashDigestEntry[]> {
  const dataBytes = new Uint8Array(utf8Encoder.encode(input));
  const md5Bytes = computeMd5Bytes(dataBytes);

  const [sha1Bytes, sha256Bytes, sha384Bytes, sha512Bytes] = await Promise.all([
    computeSubtleDigest("SHA-1", dataBytes),
    computeSubtleDigest("SHA-256", dataBytes),
    computeSubtleDigest("SHA-384", dataBytes),
    computeSubtleDigest("SHA-512", dataBytes),
  ]);

  const entries: HashDigestEntry[] = [
    {
      id: "sha256",
      label: "SHA-256",
      bits: 256,
      value: encodeDigestBytes(sha256Bytes, options.encoding),
      isHmac: false,
    },
    {
      id: "sha512",
      label: "SHA-512",
      bits: 512,
      value: encodeDigestBytes(sha512Bytes, options.encoding),
      isHmac: false,
    },
    {
      id: "sha384",
      label: "SHA-384",
      bits: 384,
      value: encodeDigestBytes(sha384Bytes, options.encoding),
      isHmac: false,
    },
    {
      id: "sha1",
      label: "SHA-1",
      bits: 160,
      value: encodeDigestBytes(sha1Bytes, options.encoding),
      isHmac: false,
      note: "Legacy checksum only",
    },
    {
      id: "md5",
      label: "MD5",
      bits: 128,
      value: encodeDigestBytes(md5Bytes, options.encoding),
      isHmac: false,
      note: "Legacy checksum only",
    },
  ];

  if (options.hmacSecret.length > 0) {
    const keyBytes = new Uint8Array(utf8Encoder.encode(options.hmacSecret));
    const [hmac256, hmac512] = await Promise.all([
      computeSubtleHmac("SHA-256", keyBytes, dataBytes),
      computeSubtleHmac("SHA-512", keyBytes, dataBytes),
    ]);

    entries.unshift(
      {
        id: "hmac-sha256",
        label: "HMAC-SHA256",
        bits: 256,
        value: encodeDigestBytes(hmac256, options.encoding),
        isHmac: true,
      },
      {
        id: "hmac-sha512",
        label: "HMAC-SHA512",
        bits: 512,
        value: encodeDigestBytes(hmac512, options.encoding),
        isHmac: true,
      },
    );
  }

  return entries;
}

export function findMatchingHash(
  entries: ReadonlyArray<HashDigestEntry>,
  expected: string,
): HashDigestEntry | null {
  const normalized = expected.trim();
  if (!normalized) {
    return null;
  }
  const lower = normalized.toLowerCase();
  return (
    entries.find(
      (entry) =>
        entry.value === normalized || entry.value.toLowerCase() === lower,
    ) ?? null
  );
}

export function runHashPreview(
  input: string,
  options: HashGeneratorOptions = DEFAULT_HASH_OPTIONS,
): FormatResult {
  const bytes = utf8Encoder.encode(input);
  const md5 = encodeDigestBytes(computeMd5Bytes(bytes), options.encoding);
  return { ok: true, output: md5, statusLabel: "MD5 ready" };
}
