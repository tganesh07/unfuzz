"use client";

import { useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { json } from "@codemirror/lang-json";
import {
  MSSQL,
  MySQL,
  PLSQL,
  PostgreSQL,
  SQLite,
  StandardSQL,
  sql,
} from "@codemirror/lang-sql";
import { xml } from "@codemirror/lang-xml";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import type { EditorLanguage, SqlDialect } from "@/tools/types";
import { useTheme } from "./ThemeProvider";

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  language: EditorLanguage;
  sqlDialect?: SqlDialect;
  readOnly?: boolean;
  placeholder?: string;
  ariaLabel: string;
}

const darkEditorTheme = EditorView.theme(
  {
    "&": {
      backgroundColor: "#101114",
      color: "#f2eeeb",
    },
    ".cm-content": {
      caretColor: "#e4a298",
      padding: "12px 0",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "#e4a298",
      borderLeftWidth: "2px",
    },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      {
        backgroundColor: "rgba(228, 162, 152, 0.24)",
      },
    ".cm-activeLine": {
      backgroundColor: "rgba(242, 238, 235, 0.04)",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "rgba(228, 162, 152, 0.1)",
      color: "#e4a298",
    },
    ".cm-gutters": {
      backgroundColor: "#15161a",
      color: "#6b6765",
      borderRight: "1px solid #272930",
    },
    ".cm-lineNumbers .cm-gutterElement": {
      padding: "0 10px 0 12px",
      minWidth: "42px",
    },
    ".cm-foldGutter .cm-gutterElement": {
      padding: "0 5px",
      color: "#767270",
    },
    ".cm-foldPlaceholder": {
      backgroundColor: "#22242a",
      border: "1px solid #3d4049",
      color: "#a7a2a0",
      borderRadius: "4px",
      padding: "0 5px",
    },
    ".cm-matchingBracket, .cm-nonmatchingBracket": {
      backgroundColor: "rgba(228, 162, 152, 0.22)",
      outline: "1px solid rgba(228, 162, 152, 0.45)",
      borderRadius: "2px",
    },
    ".cm-placeholder": {
      color: "#6b6765",
    },
  },
  { dark: true },
);

const darkHighlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword], color: "#e6a399", fontWeight: "600" },
  { tag: [tags.tagName, tags.angleBracket], color: "#e6a399" },
  { tag: [tags.propertyName, tags.attributeName], color: "#dec094" },
  { tag: [tags.string, tags.attributeValue, tags.special(tags.string)], color: "#94d1b4" },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: "#f0c27f" },
  { tag: [tags.comment, tags.meta, tags.processingInstruction], color: "#767270", fontStyle: "italic" },
  { tag: [tags.operator, tags.punctuation, tags.separator, tags.bracket], color: "#a7a2a0" },
  { tag: [tags.variableName, tags.function(tags.variableName)], color: "#f2eeeb" },
  { tag: [tags.typeName, tags.className], color: "#f0b9b0" },
  { tag: tags.invalid, color: "#f28482", textDecoration: "underline wavy" },
]);

const lightEditorTheme = EditorView.theme(
  {
    "&": {
      backgroundColor: "#fdfcfc",
      color: "#1c1d20",
    },
    ".cm-content": {
      caretColor: "#b56459",
      padding: "12px 0",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "#b56459",
      borderLeftWidth: "2px",
    },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      {
        backgroundColor: "rgba(181, 100, 89, 0.18)",
      },
    ".cm-activeLine": {
      backgroundColor: "rgba(28, 29, 32, 0.03)",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "rgba(181, 100, 89, 0.1)",
      color: "#9a5046",
    },
    ".cm-gutters": {
      backgroundColor: "#f5f3f1",
      color: "#8e8884",
      borderRight: "1px solid #e2dedb",
    },
    ".cm-lineNumbers .cm-gutterElement": {
      padding: "0 10px 0 12px",
      minWidth: "42px",
    },
    ".cm-foldGutter .cm-gutterElement": {
      padding: "0 5px",
      color: "#847f7c",
    },
    ".cm-foldPlaceholder": {
      backgroundColor: "#f0eeec",
      border: "1px solid #c9c3be",
      color: "#5c5856",
      borderRadius: "4px",
      padding: "0 5px",
    },
    ".cm-matchingBracket, .cm-nonmatchingBracket": {
      backgroundColor: "rgba(181, 100, 89, 0.18)",
      outline: "1px solid rgba(181, 100, 89, 0.42)",
      borderRadius: "2px",
    },
    ".cm-placeholder": {
      color: "#96908c",
    },
  },
  { dark: false },
);

const lightHighlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword], color: "#a85348", fontWeight: "600" },
  { tag: [tags.tagName, tags.angleBracket], color: "#a85348" },
  { tag: [tags.propertyName, tags.attributeName], color: "#8a6530" },
  { tag: [tags.string, tags.attributeValue, tags.special(tags.string)], color: "#267d57" },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: "#b45309" },
  { tag: [tags.comment, tags.meta, tags.processingInstruction], color: "#847f7c", fontStyle: "italic" },
  { tag: [tags.operator, tags.punctuation, tags.separator, tags.bracket], color: "#5c5856" },
  { tag: [tags.variableName, tags.function(tags.variableName)], color: "#1c1d20" },
  { tag: [tags.typeName, tags.className], color: "#b56459" },
  { tag: tags.invalid, color: "#c83e3b", textDecoration: "underline wavy" },
]);

const DARK_THEME_EXT: Extension = [
  darkEditorTheme,
  syntaxHighlighting(darkHighlightStyle),
];

const LIGHT_THEME_EXT: Extension = [
  lightEditorTheme,
  syntaxHighlighting(lightHighlightStyle),
];

function resolveSqlDialect(dialect?: SqlDialect) {
  switch (dialect) {
    case "postgresql":
      return PostgreSQL;
    case "mysql":
      return MySQL;
    case "tsql":
      return MSSQL;
    case "sqlite":
      return SQLite;
    case "plsql":
      return PLSQL;
    case "auto":
    case "bigquery":
    case "sql":
    default:
      return StandardSQL;
  }
}

export function CodeEditor({
  value,
  onChange,
  language,
  sqlDialect,
  readOnly = false,
  placeholder,
  ariaLabel,
}: CodeEditorProps) {
  const { theme } = useTheme();

  const extensions = useMemo<Extension[]>(() => {
    const list: Extension[] = [
      EditorView.contentAttributes.of({ "aria-label": ariaLabel }),
    ];

    if (language === "sql") {
      list.push(sql({ dialect: resolveSqlDialect(sqlDialect) }));
    } else if (language === "json") {
      list.push(json());
    } else if (language === "xml") {
      list.push(xml());
    } else {
      list.push(EditorView.lineWrapping);
    }

    if (readOnly) {
      list.push(EditorView.editable.of(false));
    }

    return list;
  }, [ariaLabel, language, readOnly, sqlDialect]);

  return (
    <CodeMirror
      value={value}
      onChange={readOnly ? undefined : onChange}
      theme={theme === "light" ? LIGHT_THEME_EXT : DARK_THEME_EXT}
      extensions={extensions}
      editable={!readOnly}
      readOnly={readOnly}
      placeholder={placeholder}
      height="100%"
      maxHeight="100%"
      basicSetup={{
        lineNumbers: true,
        foldGutter: true,
        highlightActiveLine: !readOnly,
        highlightActiveLineGutter: !readOnly,
        bracketMatching: true,
        autocompletion: false,
        searchKeymap: true,
        indentOnInput: true,
        tabSize: 2,
      }}
    />
  );
}
