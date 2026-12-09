import { describe, expect, it } from "vitest";
import { DEFAULT_XML_OPTIONS, formatXml, XML_SAMPLE_INPUT } from "../xml";

describe("formatXml", () => {
  it("returns empty output for blank input", () => {
    expect(formatXml("")).toEqual({
      ok: true,
      output: "",
      statusLabel: "Ready",
    });
    expect(formatXml("   \n\t")).toEqual({
      ok: true,
      output: "",
      statusLabel: "Ready",
    });
  });

  it("prettifies XML with 2-space, 4-space, and tab indentation", () => {
    const input = "<root><child><name>Byte Beauty</name></child></root>";

    const two = formatXml(input, {
      mode: "prettify",
      indent: "2",
      inlineText: true,
    });
    const four = formatXml(input, {
      mode: "prettify",
      indent: "4",
      inlineText: true,
    });
    const tab = formatXml(input, {
      mode: "prettify",
      indent: "tab",
      inlineText: true,
    });

    expect(two.ok && two.output).toContain("\n  <child>");
    expect(four.ok && four.output).toContain("\n    <child>");
    expect(tab.ok && tab.output).toContain("\n\t<child>");
  });

  it("toggles inline text content collapse cleanly", () => {
    const input = "<root><title>Byte Beauty</title></root>";

    const inlineOn = formatXml(input, {
      mode: "prettify",
      indent: "2",
      inlineText: true,
    });
    const inlineOff = formatXml(input, {
      mode: "prettify",
      indent: "2",
      inlineText: false,
    });

    expect(inlineOn.ok && inlineOn.output).toContain("<title>Byte Beauty</title>");
    expect(inlineOff.ok && inlineOff.output).toContain("<title>\n    Byte Beauty\n  </title>");
  });

  it("minifies XML while preserving attributes and elements", () => {
    const result = formatXml(XML_SAMPLE_INPUT, {
      mode: "minify",
      indent: "2",
      inlineText: true,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.output).not.toContain("\n");
      expect(result.output).toContain("<name>Byte Beauty</name>");
      expect(result.output).toContain("<![CDATA[Keep <raw> payloads & symbols local.]]>");
    }
  });

  it("preserves XML declaration, comments, and CDATA in prettify mode", () => {
    const result = formatXml(XML_SAMPLE_INPUT, DEFAULT_XML_OPTIONS);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.output).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(result.output).toContain("<!-- Comments and CDATA are preserved -->");
      expect(result.output).toContain("<![CDATA[Keep <raw> payloads & symbols local.]]>");
    }
  });

  it("strictly rejects malformed XML documents", () => {
    const mismatched = formatXml("<root><item>hello</wrong></root>", DEFAULT_XML_OPTIONS);
    expect(mismatched.ok).toBe(false);

    const unclosed = formatXml("<root><item>unclosed</root>", DEFAULT_XML_OPTIONS);
    expect(unclosed.ok).toBe(false);

    const multipleRoots = formatXml("<a/><b/>", DEFAULT_XML_OPTIONS);
    expect(multipleRoots.ok).toBe(false);

    const brokenAttr = formatXml('<root attr="unclosed></root>', DEFAULT_XML_OPTIONS);
    expect(brokenAttr.ok).toBe(false);
  });
});
