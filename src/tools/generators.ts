import type {
  FormatResult,
  GeneratorMode,
  GeneratorsOptions,
} from "./types";

export const GENERATORS_SAMPLE_INPUT = "uuid-v7";

export const DEFAULT_GENERATORS_OPTIONS: GeneratorsOptions = {
  mode: "uuid-v7",
  count: 5,
  uppercase: false,
  hyphens: true,
  secretBytes: 32,
  apiKeyPrefix: "uf_",
  passwordLength: 24,
  includeUpper: true,
  includeLower: true,
  includeDigits: true,
  includeSymbols: true,
  excludeAmbiguous: false,
};

export interface GeneratorModeSpec {
  id: GeneratorMode;
  label: string;
  description: string;
}

export const GENERATOR_MODES: ReadonlyArray<GeneratorModeSpec> = [
  {
    id: "uuid-v7",
    label: "UUID v7",
    description: "RFC 9562 time-ordered UUID (ideal for database primary keys)",
  },
  {
    id: "uuid-v4",
    label: "UUID v4",
    description: "RFC 4122/9562 cryptographically random UUID (122-bit entropy)",
  },
  {
    id: "api-key",
    label: "API Key",
    description: "URL-safe Base64URL secret token with optional prefix",
  },
  {
    id: "hex-secret",
    label: "Hex Secret",
    description: "Cryptographic hex key for JWT/HMAC/AES secrets",
  },
  {
    id: "password",
    label: "Password",
    description: "Rejection-sampled CSPRNG password with entropy calculation",
  },
];

const UPPER_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER_CHARS = "abcdefghijklmnopqrstuvwxyz";
const DIGIT_CHARS = "0123456789";
const SYMBOL_CHARS = "!@#$%^&*()-_=+[]{}|;:,.<>?";
const AMBIGUOUS_RE = /[0O1lI]/g;

function getCryptoRandomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function formatUuidBytes(
  bytes: Uint8Array,
  hyphens: boolean,
  uppercase: boolean,
): string {
  const hex = bytesToHex(bytes);
  const formatted = hyphens
    ? `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
    : hex;
  return uppercase ? formatted.toUpperCase() : formatted;
}

export function generateUuidV4(hyphens = true, uppercase = false): string {
  const bytes = getCryptoRandomBytes(16);
  // Set version 4 (0100xxxx)
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  // Set RFC 4122 variant (10xxxxxx)
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return formatUuidBytes(bytes, hyphens, uppercase);
}

export function generateUuidV7(
  hyphens = true,
  uppercase = false,
  timestampMs: number = Date.now(),
): string {
  const bytes = getCryptoRandomBytes(16);
  const ts = BigInt(Math.max(0, Math.floor(timestampMs)));
  bytes[0] = Number((ts >> BigInt(40)) & BigInt(0xff));
  bytes[1] = Number((ts >> BigInt(32)) & BigInt(0xff));
  bytes[2] = Number((ts >> BigInt(24)) & BigInt(0xff));
  bytes[3] = Number((ts >> BigInt(16)) & BigInt(0xff));
  bytes[4] = Number((ts >> BigInt(8)) & BigInt(0xff));
  bytes[5] = Number(ts & BigInt(0xff));
  // Version 7 (0111xxxx)
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  // Variant 10xxxxxx
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return formatUuidBytes(bytes, hyphens, uppercase);
}

export function generateApiKey(byteLength = 32, prefix = "uf_"): string {
  const clamped = Math.min(Math.max(Math.floor(byteLength), 8), 128);
  const bytes = getCryptoRandomBytes(clamped);
  return `${prefix}${bytesToBase64Url(bytes)}`;
}

export function generateHexSecret(byteLength = 32, uppercase = false): string {
  const clamped = Math.min(Math.max(Math.floor(byteLength), 8), 128);
  const hex = bytesToHex(getCryptoRandomBytes(clamped));
  return uppercase ? hex.toUpperCase() : hex;
}

export function buildPasswordCharset(options: GeneratorsOptions): string {
  let pool = "";
  if (options.includeUpper) pool += UPPER_CHARS;
  if (options.includeLower) pool += LOWER_CHARS;
  if (options.includeDigits) pool += DIGIT_CHARS;
  if (options.includeSymbols) pool += SYMBOL_CHARS;
  if (!pool) pool = LOWER_CHARS + DIGIT_CHARS;
  if (options.excludeAmbiguous) {
    const cleaned = pool.replace(AMBIGUOUS_RE, "");
    if (cleaned.length > 0) {
      pool = cleaned;
    }
  }
  return pool;
}

function randomUnbiasedIndex(maxExclusive: number): number {
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  while (true) {
    globalThis.crypto.getRandomValues(buf);
    if (buf[0] < limit) {
      return buf[0] % maxExclusive;
    }
  }
}

export function generatePassword(options: GeneratorsOptions): string {
  const charset = buildPasswordCharset(options);
  const length = Math.min(Math.max(Math.floor(options.passwordLength), 8), 128);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += charset[randomUnbiasedIndex(charset.length)];
  }
  return out;
}

export interface EntropySummary {
  bits: number;
  strength: "Weak" | "Moderate" | "Strong" | "Very Strong";
}

export function estimateEntropyBits(options: GeneratorsOptions): EntropySummary {
  let bits = 0;
  switch (options.mode) {
    case "uuid-v4":
      bits = 122;
      break;
    case "uuid-v7":
      bits = 74; // 74 random bits + 48-bit timestamp
      break;
    case "api-key":
    case "hex-secret":
      bits = Math.min(Math.max(Math.floor(options.secretBytes), 8), 128) * 8;
      break;
    case "password": {
      const poolSize = buildPasswordCharset(options).length;
      const length = Math.min(
        Math.max(Math.floor(options.passwordLength), 8),
        128,
      );
      bits = Math.round(length * Math.log2(poolSize));
      break;
    }
  }

  let strength: EntropySummary["strength"];
  if (bits >= 120) {
    strength = "Very Strong";
  } else if (bits >= 72) {
    strength = "Strong";
  } else if (bits >= 50) {
    strength = "Moderate";
  } else {
    strength = "Weak";
  }

  return { bits, strength };
}

export function generateBatch(options: GeneratorsOptions): string[] {
  const count = Math.min(Math.max(Math.floor(options.count), 1), 50);
  const results: string[] = [];
  const now = Date.now();

  for (let i = 0; i < count; i += 1) {
    switch (options.mode) {
      case "uuid-v4":
        results.push(generateUuidV4(options.hyphens, options.uppercase));
        break;
      case "uuid-v7":
        // Keep batch timestamps monotonically non-decreasing
        results.push(
          generateUuidV7(options.hyphens, options.uppercase, now + i),
        );
        break;
      case "api-key":
        results.push(generateApiKey(options.secretBytes, options.apiKeyPrefix));
        break;
      case "hex-secret":
        results.push(
          generateHexSecret(options.secretBytes, options.uppercase),
        );
        break;
      case "password":
        results.push(generatePassword(options));
        break;
    }
  }

  return results;
}

export function runGeneratorsPreview(
  _input: string,
  options: GeneratorsOptions = DEFAULT_GENERATORS_OPTIONS,
): FormatResult {
  const items = generateBatch({ ...options, count: 1 });
  return {
    ok: true,
    output: items[0] ?? "",
    statusLabel: `${estimateEntropyBits(options).bits} bits entropy`,
  };
}
