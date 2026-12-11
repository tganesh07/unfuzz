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
      backgroundColor: "#0f1419",
      color: "#e6edf3",
    },
    ".cm-content": {
      caretColor: "#2dd4bf",
      padding: "12px 0",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "#2dd4bf",
      borderLeftWidth: "2px",
    },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      {
        backgroundColor: "rgba(45, 212, 191, 0.22)",
      },
    ".cm-activeLine": {
      backgroundColor: "rgba(148, 163, 184, 0.06)",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "rgba(45, 212, 191, 0.08)",
      color: "#2dd4bf",
    },
    ".cm-gutters": {
      backgroundColor: "#131920",
      color: "#5f7080",
      borderRight: "1px solid #222c36",
    },
    ".cm-lineNumbers .cm-gutterElement": {
      padding: "0 10px 0 12px",
      minWidth: "42px",
    },
    ".cm-foldGutter .cm-gutterElement": {
      padding: "0 5px",
      color: "#6b7c8d",
    },
    ".cm-foldPlaceholder": {
      backgroundColor: "#1b242d",
      border: "1px solid #324150",
      color: "#9aaab8",
      borderRadius: "4px",
      padding: "0 5px",
    },
    ".cm-matchingBracket, .cm-nonmatchingBracket": {
      backgroundColor: "rgba(45, 212, 191, 0.2)",
      outline: "1px solid rgba(45, 212, 191, 0.45)",
      borderRadius: "2px",
    },
    ".cm-placeholder": {
      color: "#5c6d7d",
    },
  },
  { dark: true },
);

const darkHighlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword], color: "#2dd4bf", fontWeight: "600" },
  { tag: [tags.tagName, tags.angleBracket], color: "#2dd4bf" },
  { tag: [tags.propertyName, tags.attributeName], color: "#7dd3fc" },
  { tag: [tags.string, tags.attributeValue, tags.special(tags.string)], color: "#86efac" },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: "#fbbf24" },
  { tag: [tags.comment, tags.meta, tags.processingInstruction], color: "#6b7c8d", fontStyle: "italic" },
  { tag: [tags.operator, tags.punctuation, tags.separator, tags.bracket], color: "#94a3b8" },
  { tag: [tags.variableName, tags.function(tags.variableName)], color: "#e2e8f0" },
  { tag: [tags.typeName, tags.className], color: "#5eead4" },
  { tag: tags.invalid, color: "#f87171", textDecoration: "underline wavy" },
]);

const lightEditorTheme = EditorView.theme(
  {
    "&": {
      backgroundColor: "#fcfdfd",
      color: "#111921",
    },
    ".cm-content": {
      caretColor: "#0d9488",
      padding: "12px 0",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "#0d9488",
      borderLeftWidth: "2px",
    },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      {
        backgroundColor: "rgba(13, 148, 136, 0.18)",
      },
    ".cm-activeLine": {
      backgroundColor: "rgba(15, 23, 42, 0.035)",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "rgba(13, 148, 136, 0.1)",
      color: "#0f766e",
    },
    ".cm-gutters": {
      backgroundColor: "#f4f7f9",
      color: "#7b8c9b",
      borderRight: "1px solid #d9e3ea",
    },
    ".cm-lineNumbers .cm-gutterElement": {
      padding: "0 10px 0 12px",
      minWidth: "42px",
    },
    ".cm-foldGutter .cm-gutterElement": {
      padding: "0 5px",
      color: "#6b7c8d",
    },
    ".cm-foldPlaceholder": {
      backgroundColor: "#e8eff3",
      border: "1px solid #c3d1db",
      color: "#465766",
      borderRadius: "4px",
      padding: "0 5px",
    },
    ".cm-matchingBracket, .cm-nonmatchingBracket": {
      backgroundColor: "rgba(13, 148, 136, 0.18)",
      outline: "1px solid rgba(13, 148, 136, 0.42)",
      borderRadius: "2px",
    },
    ".cm-placeholder": {
      color: "#8092a1",
    },
  },
  { dark: false },
);

const lightHighlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword], color: "#0f766e", fontWeight: "600" },
  { tag: [tags.tagName, tags.angleBracket], color: "#0f766e" },
  { tag: [tags.propertyName, tags.attributeName], color: "#0369a1" },
  { tag: [tags.string, tags.attributeValue, tags.special(tags.string)], color: "#15803d" },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: "#b45309" },
  { tag: [tags.comment, tags.meta, tags.processingInstruction], color: "#64748b", fontStyle: "italic" },
  { tag: [tags.operator, tags.punctuation, tags.separator, tags.bracket], color: "#475569" },
  { tag: [tags.variableName, tags.function(tags.variableName)], color: "#1e293b" },
  { tag: [tags.typeName, tags.className], color: "#0d9488" },
  { tag: tags.invalid, color: "#dc2626", textDecoration: "underline wavy" },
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
