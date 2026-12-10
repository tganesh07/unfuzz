/**
 * Adaptive debounce delays for live formatting.
 *
 * Small payloads stay synchronous so typing still feels instant.
 * Larger payloads wait for a short pause so expensive parsers
 * (SQL / JSON / XML) are not re-run on every keystroke.
 */
export function getFormatDebounceMs(charCount: number): number {
  if (charCount <= 0) {
    return 0;
  }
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
