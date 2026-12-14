import type { Base64Options, FormatResult } from "./types";

export const DEFAULT_BASE64_OPTIONS: Base64Options = {
  mode: "encode",
  variant: "standard",
  noPadding: false,
  lineWrap: false,
};

export const BASE64_SAMPLE_INPUT = `apiVersion: v1
kind: Secret
metadata:
  name: unfuzz-demo-secret
stringData:
  apiKey: "uf_demo_not_a_real_key_2026"
  greeting: "Hello from Unfuzz — UTF-8 safe café 🚀"`;

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder("utf-8", { fatal: true });

function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function wrapLines(text: string, width = 76): string {
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += width) {
    chunks.push(text.slice(i, i + width));
  }
  return chunks.join("\n");
}

export function transformBase64(
  input: string,
  options: Base64Options = DEFAULT_BASE64_OPTIONS,
): FormatResult {
  if (input.length === 0) {
    return { ok: true, output: "", statusLabel: "Ready" };
  }

  try {
    if (options.mode === "encode") {
      const bytes = utf8Encoder.encode(input);
      let encoded = bytesToBase64(bytes);

      if (options.variant === "url") {
        encoded = encoded.replace(/\+/g, "-").replace(/\//g, "_");
      }

      if (options.noPadding) {
        encoded = encoded.replace(/=+$/, "");
      }

      if (options.lineWrap) {
        encoded = wrapLines(encoded, 76);
      }

      const variantLabel =
        options.variant === "url" ? "URL-safe Base64" : "Standard Base64";
      return {
        ok: true,
        output: encoded,
        statusLabel: `Encoded · ${variantLabel}`,
      };
    }

    // Decode mode: ignore whitespace/newlines and accept both standard & URL-safe alphabets
    const compact = input.replace(/\s+/g, "");
    if (compact.length === 0) {
      return { ok: true, output: "", statusLabel: "Ready" };
    }

    const allowedPattern =
      options.variant === "url"
        ? /^[A-Za-z0-9_-]+={0,2}$/
        : /^[A-Za-z0-9+/=_-]+$/;

    if (!allowedPattern.test(compact)) {
      return {
        ok: false,
        output: "",
        error: {
          message:
            options.variant === "url"
              ? "Input contains characters outside the URL-safe Base64 alphabet (A–Z, a–z, 0–9, -, _)."
              : "Input contains characters outside the Base64 alphabet (A–Z, a–z, 0–9, +, /, =).",
        },
      };
    }

    const normalized = compact.replace(/-/g, "+").replace(/_/g, "/");
    const stripped = normalized.replace(/=+$/, "");
    const mod = stripped.length % 4;
    if (mod === 1) {
      return {
        ok: false,
        output: "",
        error: {
          message:
            "Invalid Base64 length (cannot have 1 trailing character modulo 4).",
        },
      };
    }

    const padded = mod === 0 ? stripped : stripped + "=".repeat(4 - mod);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }

    let decoded: string;
    try {
      decoded = utf8Decoder.decode(bytes);
    } catch {
      return {
        ok: false,
        output: "",
        error: {
          message:
            "Decoded bytes are not valid UTF-8 text (this payload may be binary data).",
        },
      };
    }

    return {
      ok: true,
      output: decoded,
      statusLabel: `Decoded · ${bytes.length} UTF-8 bytes`,
    };
  } catch (err) {
    return {
      ok: false,
      output: "",
      error: {
        message:
          err instanceof Error ? err.message : "Unable to process Base64 input.",
      },
    };
  }
}
