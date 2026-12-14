/**
 * Performance thresholds and adaptive debounce helpers for Unfuzz.
 *
 * Keeps small payloads instant (0 ms), debounces medium-to-large payloads
 * so parsers/differs do not run on every keystroke, pauses live execution
 * above 500 KB in favor of an explicit manual trigger, and auto-collapses
 * unchanged context on large diffs (> 300 lines) to keep DOM scrolling smooth.
 */

export const LARGE_PAYLOAD_THRESHOLD = 500_000;
export const AUTO_COLLAPSE_DIFF_LINES = 300;

export function getFormatDebounceMs(charCount: number): number {
  if (charCount < 8_000) {
    return 0;
  }
  if (charCount < 50_000) {
    return 150;
  }
  if (charCount < 200_000) {
    return 300;
  }
  return 450;
}

export function getCompareDebounceMs(totalCharCount: number): number {
  if (totalCharCount < 4_000) {
    return 0;
  }
  if (totalCharCount < 30_000) {
    return 180;
  }
  if (totalCharCount < 150_000) {
    return 320;
  }
  return 480;
}

export function isLargePayload(charCount: number): boolean {
  return charCount >= LARGE_PAYLOAD_THRESHOLD;
}

export function shouldAutoCollapseDiff(
  totalRows: number,
  identical: boolean,
  userExplicitChangesOnly: boolean | null,
): boolean {
  if (identical) {
    return false;
  }
  if (userExplicitChangesOnly !== null) {
    return userExplicitChangesOnly;
  }
  return totalRows > AUTO_COLLAPSE_DIFF_LINES;
}
