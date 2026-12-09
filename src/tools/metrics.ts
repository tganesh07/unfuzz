import type { TextMetrics } from "./types";

const utf8Encoder = new TextEncoder();

export function measureText(value: string): TextMetrics {
  if (value.length === 0) {
    return { lines: 0, chars: 0, bytes: 0 };
  }

  let lines = 1;
  for (let i = 0; i < value.length; i += 1) {
    if (value.charCodeAt(i) === 10) {
      lines += 1;
    }
  }

  return {
    lines,
    chars: value.length,
    bytes: utf8Encoder.encode(value).length,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
