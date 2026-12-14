"use client";

import { useCallback, useEffect, useState } from "react";

export interface DebouncedState<T> {
  debouncedValue: T;
  isPending: boolean;
  flush: (overrideValue?: T) => void;
}

/**
 * Adaptive debounce hook with optional manual-pause mode and synchronous flush.
 *
 * - When `paused` is false and `delayMs <= 0`: returns live `value` directly
 *   with zero timer overhead and zero extra re-renders during typing.
 * - When `paused` is false and `delayMs > 0`: waits for `delayMs` of inactivity
 *   before committing `value`.
 * - When `paused` is true (e.g., > 500 KB large payload): holds the last settled
 *   snapshot until `flush()` is explicitly triggered by the user.
 */
export function useDebouncedValue<T>(
  value: T,
  delayMs: number,
  paused = false,
): DebouncedState<T> {
  const [settled, setSettled] = useState<T>(value);

  useEffect(() => {
    if (paused || delayMs <= 0) {
      return;
    }

    const timerId = window.setTimeout(() => {
      setSettled(value);
    }, delayMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [value, delayMs, paused]);

  const flush = useCallback(
    (overrideValue?: T) => {
      setSettled(overrideValue !== undefined ? overrideValue : value);
    },
    [value],
  );

  if (!paused && delayMs <= 0) {
    return {
      debouncedValue: value,
      isPending: false,
      flush,
    };
  }

  return {
    debouncedValue: settled,
    isPending: !Object.is(value, settled),
    flush,
  };
}
