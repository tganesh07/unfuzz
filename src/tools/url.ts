import type { FormatResult, UrlEncoderOptions } from "./types";

export const DEFAULT_URL_OPTIONS: UrlEncoderOptions = {
  mode: "encode",
  scope: "component",
  spaceAsPlus: false,
};

export const URL_SAMPLE_INPUT =
  "https://bytebeauty.dev/search?q=sql & json formatter&tag=client-side + private&note=100% local";

export function transformUrl(
  input: string,
  options: UrlEncoderOptions = DEFAULT_URL_OPTIONS,
): FormatResult {
  if (input.length === 0) {
    return { ok: true, output: "", statusLabel: "Ready" };
  }

  try {
    if (options.mode === "encode") {
      let encoded =
        options.scope === "full"
          ? encodeURI(input)
          : encodeURIComponent(input);

      if (options.spaceAsPlus) {
        encoded = encoded.replace(/%20/g, "+");
      }

      return {
        ok: true,
        output: encoded,
        statusLabel:
          options.scope === "full"
            ? "Encoded · Full URI"
            : "Encoded · Component",
      };
    }

    const prepared = options.spaceAsPlus ? input.replace(/\+/g, "%20") : input;
    const decoded =
      options.scope === "full"
        ? decodeURI(prepared)
        : decodeURIComponent(prepared);

    return {
      ok: true,
      output: decoded,
      statusLabel:
        options.scope === "full" ? "Decoded · Full URI" : "Decoded · Component",
    };
  } catch (err) {
    const message =
      err instanceof URIError
        ? "Malformed percent-encoding sequence (check '%' escapes such as incomplete UTF-8 bytes or invalid hex digits)."
        : err instanceof Error
          ? err.message
          : "Unable to process URL input.";

    return {
      ok: false,
      output: "",
      error: { message },
    };
  }
}
