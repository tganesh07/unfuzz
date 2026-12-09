import xmlFormat from "xml-formatter";
import type {
  FormatError,
  FormatResult,
  IndentOption,
  XmlFormatterOptions,
} from "./types";

export const DEFAULT_XML_OPTIONS: XmlFormatterOptions = {
  mode: "prettify",
  indent: "2",
  inlineText: true,
};

export const XML_SAMPLE_INPUT = `<?xml version="1.0" encoding="UTF-8"?><catalog env="production"><service id="bb-01"><name>Byte Beauty</name><privacy clientSide="true">Zero backend processing</privacy><tools><tool slug="sql-formatter" status="active"/><tool slug="xml-formatter" status="active"/></tools><!-- Comments and CDATA are preserved --><notes><![CDATA[Keep <raw> payloads & symbols local.]]></notes></service></catalog>`;

function resolveIndent(indent: IndentOption): string {
  if (indent === "tab") {
    return "\t";
  }
  return indent === "4" ? "    " : "  ";
}

function cleanParserErrorText(raw: string): FormatError {
  const cleaned = raw
    .replace(/This page contains the following errors:\s*/gi, "")
    .replace(
      /Below is a rendering of the page up to the first error\.?\s*/gi,
      "",
    )
    .replace(/XML Parsing Error:\s*/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  const lineColPatterns = [
    /error on line\s+(\d+)\s+at column\s+(\d+)/i,
    /line\s+number\s+(\d+),?\s+column\s+(\d+)/i,
    /line\s+(\d+),?\s+column\s+(\d+)/i,
    /line\s+(\d+):(\d+)/i,
  ];

  for (const pattern of lineColPatterns) {
    const match = cleaned.match(pattern);
    if (match) {
      return {
        message: cleaned || "Malformed XML document.",
        line: Number.parseInt(match[1], 10),
        column: Number.parseInt(match[2], 10),
      };
    }
  }

  return {
    message: cleaned || "Malformed XML document.",
  };
}

function validateXmlWithDomParser(input: string): FormatError | null {
  if (typeof DOMParser === "undefined") {
    return null;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(input, "application/xml");

  const parserErrors = doc.getElementsByTagName("parsererror");
  const nsParserErrors = doc.getElementsByTagNameNS(
    "http://www.mozilla.org/newlayout/xml/parsererror.xml",
    "parsererror",
  );
  const errorNode =
    parserErrors[0] ??
    nsParserErrors[0] ??
    (doc.documentElement?.localName === "parsererror"
      ? doc.documentElement
      : null);

  if (errorNode) {
    return cleanParserErrorText(errorNode.textContent ?? "Malformed XML.");
  }

  if (!doc.documentElement) {
    return { message: "XML document must contain a root element." };
  }

  return null;
}

export function formatXml(
  input: string,
  options: XmlFormatterOptions = DEFAULT_XML_OPTIONS,
): FormatResult {
  if (input.trim().length === 0) {
    return { ok: true, output: "", statusLabel: "Ready" };
  }

  const domError = validateXmlWithDomParser(input);
  if (domError) {
    return {
      ok: false,
      output: "",
      error: domError,
    };
  }

  try {
    const output =
      options.mode === "minify"
        ? xmlFormat.minify(input, {
            collapseContent: true,
            strictMode: true,
          })
        : xmlFormat(input, {
            indentation: resolveIndent(options.indent),
            collapseContent: options.inlineText,
            lineSeparator: "\n",
            whiteSpaceAtEndOfSelfclosingTag: false,
            strictMode: true,
          });

    return {
      ok: true,
      output,
      statusLabel:
        options.mode === "minify" ? "Minified · Valid XML" : "Valid XML",
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Invalid XML document.";

    return {
      ok: false,
      output: "",
      error: cleanParserErrorText(message),
    };
  }
}
