"use client";

import { useEffect, useState } from "react";

/**
 * Returns `value` after it has stayed unchanged for `delayMs`.
 *
 * When `delayMs <= 0`, the live `value` is returned synchronously so small
 * payloads keep typing latency at zero. Debounced state is still kept in
 * sync during render so crossing into a positive delay never starts from a
 * stale snapshot.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  if (delayMs <= 0 && !Object.is(debouncedValue, value)) {
    setDebouncedValue(value);
  }

  useEffect(() => {
    if (delayMs <= 0) {
      return;
    }

    const timerId = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [value, delayMs]);

  if (delayMs <= 0) {
    return value;
  }

  return debouncedValue;
}
