import { describe, expect, it } from "vitest";
import { getFormatDebounceMs } from "../debounce";

describe("getFormatDebounceMs", () => {
  it("formats empty and small payloads immediately", () => {
    expect(getFormatDebounceMs(0)).toBe(0);
    expect(getFormatDebounceMs(1)).toBe(0);
    expect(getFormatDebounceMs(7_999)).toBe(0);
  });

  it("increases delay as payload size grows", () => {
    expect(getFormatDebounceMs(8_000)).toBe(150);
    expect(getFormatDebounceMs(49_999)).toBe(150);
    expect(getFormatDebounceMs(50_000)).toBe(300);
    expect(getFormatDebounceMs(199_999)).toBe(300);
    expect(getFormatDebounceMs(200_000)).toBe(450);
    expect(getFormatDebounceMs(1_000_000)).toBe(450);
  });
});
